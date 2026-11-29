const prisma = require('../config/database');
const EtaService = require('./eta.service');
const { emitQueueUpdate, emitTokenCalled } = require('../sockets/queue.socket');

class QueueService {
  /**
   * Helper to format a Date object or string into UTC/local midnight date
   */
  static normalizeDate(dateInput) {
    const d = dateInput ? new Date(dateInput) : new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  /**
   * ATOMIC TOKEN GENERATION
   * Must be called within a Prisma transaction
   */
  static async generateToken(doctorId, date, tx) {
    const normalizedDate = QueueService.normalizeDate(date);

    const max = await tx.appointment.aggregate({
      where: {
        doctorId,
        appointmentDate: normalizedDate,
        status: { not: 'CANCELLED' },
      },
      _max: { tokenNumber: true },
    });

    return (max._max.tokenNumber ?? 0) + 1;
  }

  /**
   * Book an appointment (shared by both ONLINE and OFFLINE channels)
   */
  static async bookAppointment({
    patientData, // { name, phone, age, gender }
    doctorId,
    hospitalId,
    source, // 'ONLINE' | 'OFFLINE'
    appointmentDate,
    performedBy, // userId or 'ONLINE_PATIENT'
  }) {
    const normalizedDate = QueueService.normalizeDate(appointmentDate);

    // Verify doctor exists and belongs to the hospital
    const doctor = await prisma.doctor.findUnique({
      where: { id: doctorId },
      include: { hospital: true, department: true },
    });

    if (!doctor) {
      throw new Error('Doctor not found');
    }

    const effectiveHospitalId = hospitalId || doctor.hospitalId;

    // Use Prisma interactive transaction for atomic patient upsert and token generation
    const result = await prisma.$transaction(async (tx) => {
      // 1. Find or create patient by phone number
      let patient = await tx.patient.findFirst({
        where: { phone: patientData.phone },
      });

      if (!patient) {
        patient = await tx.patient.create({
          data: {
            name: patientData.name,
            phone: patientData.phone,
            age: Number(patientData.age),
            gender: patientData.gender,
          },
        });
      } else {
        // Update name/age/gender if provided
        patient = await tx.patient.update({
          where: { id: patient.id },
          data: {
            name: patientData.name || patient.name,
            age: patientData.age ? Number(patientData.age) : patient.age,
            gender: patientData.gender || patient.gender,
          },
        });
      }

      // 2. Generate token atomically
      const tokenNumber = await QueueService.generateToken(doctorId, normalizedDate, tx);

      // 3. Create appointment
      const appointment = await tx.appointment.create({
        data: {
          patientId: patient.id,
          doctorId,
          hospitalId: effectiveHospitalId,
          tokenNumber,
          source,
          status: 'WAITING',
          appointmentDate: normalizedDate,
        },
        include: {
          patient: true,
          doctor: {
            include: { department: true },
          },
          hospital: true,
        },
      });

      // 4. Create Audit Log
      await tx.auditLog.create({
        data: {
          appointmentId: appointment.id,
          action: 'TOKEN_GENERATED',
          performedBy: performedBy || null,
          notes: `Generated token #${tokenNumber} via ${source}`,
        },
      });

      return appointment;
    });

    // Notify connected clients via Socket.IO
    emitQueueUpdate(doctorId, effectiveHospitalId, {
      action: 'BOOKING_CREATED',
      tokenNumber: result.tokenNumber,
    });

    // Calculate queue position and ETA
    const etaData = await this.getAppointmentETA(result.id);

    return {
      appointment: result,
      eta: etaData,
    };
  }

  /**
   * Get ETA for a specific appointment
   */
  static async getAppointmentETA(appointmentId) {
    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { doctor: true },
    });

    if (!appointment) return null;

    if (appointment.status === 'COMPLETED' || appointment.status === 'CANCELLED') {
      return {
        position: 0,
        estimatedWaitMinutes: 0,
        formattedWaitTime: appointment.status,
      };
    }

    const today = QueueService.normalizeDate(appointment.appointmentDate);

    // Patients currently waiting ahead with lower token number
    const waitingAheadCount = await prisma.appointment.count({
      where: {
        doctorId: appointment.doctorId,
        appointmentDate: today,
        tokenNumber: { lt: appointment.tokenNumber },
        status: { in: ['WAITING', 'CALLED'] },
      },
    });

    // Currently in consultation
    const currentConsultation = await prisma.appointment.findFirst({
      where: {
        doctorId: appointment.doctorId,
        appointmentDate: today,
        status: 'IN_CONSULTATION',
      },
    });

    const waitCalculation = EtaService.calculateWaitTime({
      avgConsultationMinutes: appointment.doctor.avgConsultationMinutes,
      waitingPatientsAhead: waitingAheadCount,
      currentConsultation,
    });

    return {
      position: waitingAheadCount + 1,
      ...waitCalculation,
    };
  }

  /**
   * Get queue for a doctor on a specific date
   */
  static async getDoctorQueue(doctorId, date) {
    const normalizedDate = QueueService.normalizeDate(date);

    const appointments = await prisma.appointment.findMany({
      where: {
        doctorId,
        appointmentDate: normalizedDate,
      },
      include: {
        patient: true,
        doctor: {
          select: { id: true, name: true, specialization: true, avgConsultationMinutes: true },
        },
      },
      orderBy: { tokenNumber: 'asc' },
    });

    return appointments;
  }

  /**
   * Get high-level queue status for a doctor (useful for TV displays & status chips)
   */
  static async getDoctorQueueStatus(doctorId, date) {
    const normalizedDate = QueueService.normalizeDate(date);

    const doctor = await prisma.doctor.findUnique({
      where: { id: doctorId },
      include: { department: true, hospital: true },
    });

    if (!doctor) {
      throw new Error('Doctor not found');
    }

    const appointments = await prisma.appointment.findMany({
      where: {
        doctorId,
        appointmentDate: normalizedDate,
        status: { not: 'CANCELLED' },
      },
      include: { patient: true },
      orderBy: { tokenNumber: 'asc' },
    });

    const inConsultation = appointments.find((a) => a.status === 'IN_CONSULTATION') || null;
    const called = appointments.find((a) => a.status === 'CALLED') || null;
    const currentActive = inConsultation || called || null;

    const waitingList = appointments.filter((a) => a.status === 'WAITING');
    const completedList = appointments.filter((a) => a.status === 'COMPLETED');
    const skippedList = appointments.filter((a) => a.status === 'SKIPPED');

    const nextPatients = waitingList.slice(0, 5);

    const waitCalculation = EtaService.calculateWaitTime({
      avgConsultationMinutes: doctor.avgConsultationMinutes,
      waitingPatientsAhead: waitingList.length,
      currentConsultation: inConsultation,
    });

    return {
      doctor: {
        id: doctor.id,
        name: doctor.name,
        specialization: doctor.specialization,
        department: doctor.department.name,
        avgConsultationMinutes: doctor.avgConsultationMinutes,
      },
      currentPatient: currentActive,
      nextPatients,
      waitingCount: waitingList.length,
      completedCount: completedList.length,
      skippedCount: skippedList.length,
      totalToday: appointments.length,
      eta: waitCalculation,
    };
  }

  /**
   * Doctor Action: CALL PATIENT
   */
  static async callPatient(doctorId, appointmentId, userId) {
    const today = QueueService.normalizeDate();

    let appointment;
    if (appointmentId) {
      appointment = await prisma.appointment.findUnique({
        where: { id: appointmentId },
        include: { patient: true, doctor: true },
      });
    } else {
      // Find next WAITING patient
      appointment = await prisma.appointment.findFirst({
        where: {
          doctorId,
          appointmentDate: today,
          status: 'WAITING',
        },
        include: { patient: true, doctor: true },
        orderBy: { tokenNumber: 'asc' },
      });
    }

    if (!appointment) {
      throw new Error('No patient available to call');
    }

    const updated = await prisma.appointment.update({
      where: { id: appointment.id },
      data: { status: 'CALLED' },
      include: { patient: true, doctor: true, hospital: true },
    });

    await prisma.auditLog.create({
      data: {
        appointmentId: updated.id,
        action: 'STATUS_CALLED',
        performedBy: userId || null,
        notes: `Patient token #${updated.tokenNumber} called by doctor`,
      },
    });

    // Realtime alerts
    emitTokenCalled(doctorId, updated.hospitalId, updated);
    emitQueueUpdate(doctorId, updated.hospitalId, { action: 'TOKEN_CALLED', tokenNumber: updated.tokenNumber });

    return updated;
  }

  /**
   * Doctor Action: START CONSULTATION
   */
  static async startConsultation(doctorId, appointmentId, userId) {
    const today = QueueService.normalizeDate();

    let targetId = appointmentId;
    if (!targetId) {
      const called = await prisma.appointment.findFirst({
        where: { doctorId, appointmentDate: today, status: 'CALLED' },
        orderBy: { tokenNumber: 'asc' },
      });
      if (called) {
        targetId = called.id;
      } else {
        const waiting = await prisma.appointment.findFirst({
          where: { doctorId, appointmentDate: today, status: 'WAITING' },
          orderBy: { tokenNumber: 'asc' },
        });
        if (waiting) targetId = waiting.id;
      }
    }

    if (!targetId) {
      throw new Error('No patient found to start consultation');
    }

    const updated = await prisma.appointment.update({
      where: { id: targetId },
      data: { status: 'IN_CONSULTATION' },
      include: { patient: true, doctor: true, hospital: true },
    });

    await prisma.auditLog.create({
      data: {
        appointmentId: updated.id,
        action: 'STATUS_IN_CONSULTATION',
        performedBy: userId || null,
        notes: `Consultation started for token #${updated.tokenNumber}`,
      },
    });

    emitQueueUpdate(doctorId, updated.hospitalId, { action: 'CONSULTATION_STARTED', tokenNumber: updated.tokenNumber });
    return updated;
  }

  /**
   * Doctor Action: COMPLETE CONSULTATION
   */
  static async completeConsultation(doctorId, appointmentId, userId) {
    const today = QueueService.normalizeDate();

    let targetId = appointmentId;
    if (!targetId) {
      const inConsult = await prisma.appointment.findFirst({
        where: { doctorId, appointmentDate: today, status: 'IN_CONSULTATION' },
      });
      if (inConsult) {
        targetId = inConsult.id;
      } else {
        const called = await prisma.appointment.findFirst({
          where: { doctorId, appointmentDate: today, status: 'CALLED' },
        });
        if (called) targetId = called.id;
      }
    }

    if (!targetId) {
      throw new Error('No active consultation found to complete');
    }

    const updated = await prisma.appointment.update({
      where: { id: targetId },
      data: { status: 'COMPLETED' },
      include: { patient: true, doctor: true, hospital: true },
    });

    await prisma.auditLog.create({
      data: {
        appointmentId: updated.id,
        action: 'STATUS_COMPLETED',
        performedBy: userId || null,
        notes: `Consultation completed for token #${updated.tokenNumber}`,
      },
    });

    emitQueueUpdate(doctorId, updated.hospitalId, { action: 'CONSULTATION_COMPLETED', tokenNumber: updated.tokenNumber });
    return updated;
  }

  /**
   * Doctor Action: SKIP PATIENT
   */
  static async skipPatient(doctorId, appointmentId, userId) {
    const today = QueueService.normalizeDate();

    let targetId = appointmentId;
    if (!targetId) {
      const called = await prisma.appointment.findFirst({
        where: { doctorId, appointmentDate: today, status: { in: ['CALLED', 'IN_CONSULTATION'] } },
      });
      if (called) targetId = called.id;
    }

    if (!targetId) {
      throw new Error('No patient found to skip');
    }

    const updated = await prisma.appointment.update({
      where: { id: targetId },
      data: { status: 'SKIPPED' },
      include: { patient: true, doctor: true, hospital: true },
    });

    await prisma.auditLog.create({
      data: {
        appointmentId: updated.id,
        action: 'STATUS_SKIPPED',
        performedBy: userId || null,
        notes: `Token #${updated.tokenNumber} marked as skipped/no-show`,
      },
    });

    emitQueueUpdate(doctorId, updated.hospitalId, { action: 'PATIENT_SKIPPED', tokenNumber: updated.tokenNumber });
    return updated;
  }

  /**
   * Cancel Appointment
   */
  static async cancelAppointment(appointmentId, userId, reason) {
    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment) {
      throw new Error('Appointment not found');
    }

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: 'CANCELLED' },
      include: { patient: true, doctor: true, hospital: true },
    });

    await prisma.auditLog.create({
      data: {
        appointmentId: updated.id,
        action: 'STATUS_CANCELLED',
        performedBy: userId || null,
        notes: reason || 'Appointment cancelled',
      },
    });

    emitQueueUpdate(updated.doctorId, updated.hospitalId, { action: 'APPOINTMENT_CANCELLED', tokenNumber: updated.tokenNumber });
    return updated;
  }

  /**
   * Recall Skipped Patient
   */
  static async recallPatient(appointmentId, userId) {
    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: 'WAITING' },
      include: { patient: true, doctor: true, hospital: true },
    });

    await prisma.auditLog.create({
      data: {
        appointmentId: updated.id,
        action: 'STATUS_RECALLED',
        performedBy: userId || null,
        notes: `Skipped token #${updated.tokenNumber} returned to WAITING queue`,
      },
    });

    emitQueueUpdate(updated.doctorId, updated.hospitalId, { action: 'PATIENT_RECALLED', tokenNumber: updated.tokenNumber });
    return updated;
  }
}

module.exports = QueueService;
