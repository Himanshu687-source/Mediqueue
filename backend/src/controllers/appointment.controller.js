const prisma = require('../config/database');
const QueueService = require('../services/queue.service');
const { z } = require('zod');

const bookAppointmentSchema = z.object({
  patient: z.object({
    name: z.string().min(2),
    phone: z.string().min(8),
    age: z.coerce.number().min(0).max(120),
    gender: z.string().min(1),
  }),
  doctorId: z.string().uuid(),
  hospitalId: z.string().uuid().optional(),
  appointmentDate: z.string().optional(),
});

class AppointmentController {
  /**
   * Online booking endpoint (public / patient portal)
   */
  static async bookOnline(req, res, next) {
    try {
      const validated = bookAppointmentSchema.parse(req.body);

      const result = await QueueService.bookAppointment({
        patientData: validated.patient,
        doctorId: validated.doctorId,
        hospitalId: validated.hospitalId,
        source: 'ONLINE',
        appointmentDate: validated.appointmentDate,
        performedBy: 'ONLINE_PATIENT',
      });

      return res.status(201).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Offline booking endpoint (receptionist desk)
   */
  static async bookOffline(req, res, next) {
    try {
      const validated = bookAppointmentSchema.parse(req.body);
      const userId = req.user ? req.user.id : null;
      const hospitalId = validated.hospitalId || (req.user ? req.user.hospitalId : undefined);

      const result = await QueueService.bookAppointment({
        patientData: validated.patient,
        doctorId: validated.doctorId,
        hospitalId,
        source: 'OFFLINE',
        appointmentDate: validated.appointmentDate,
        performedBy: userId,
      });

      return res.status(201).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * List appointments with filters
   */
  static async getAll(req, res, next) {
    try {
      const { doctorId, date, status, hospitalId, source } = req.query;

      const where = {};
      if (doctorId) where.doctorId = doctorId;
      if (hospitalId) where.hospitalId = hospitalId;
      if (status) where.status = status;
      if (source) where.source = source;

      if (date) {
        where.appointmentDate = QueueService.normalizeDate(date);
      }

      const appointments = await prisma.appointment.findMany({
        where,
        include: {
          patient: true,
          doctor: {
            select: { id: true, name: true, specialization: true },
          },
          hospital: {
            select: { id: true, name: true },
          },
        },
        orderBy: [{ appointmentDate: 'desc' }, { tokenNumber: 'asc' }],
      });

      return res.status(200).json({
        success: true,
        data: appointments,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get single appointment with ETA
   */
  static async getById(req, res, next) {
    try {
      const { id } = req.params;
      const appointment = await prisma.appointment.findUnique({
        where: { id },
        include: {
          patient: true,
          doctor: {
            include: { department: true },
          },
          hospital: true,
          auditLogs: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      if (!appointment) {
        return res.status(404).json({ success: false, error: 'Appointment not found' });
      }

      const eta = await QueueService.getAppointmentETA(appointment.id);

      return res.status(200).json({
        success: true,
        data: {
          ...appointment,
          eta,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update appointment details (e.g. status or notes)
   */
  static async update(req, res, next) {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;

      const appointment = await prisma.appointment.update({
        where: { id },
        data: {
          ...(status && { status }),
        },
        include: { patient: true, doctor: true },
      });

      if (notes) {
        await prisma.auditLog.create({
          data: {
            appointmentId: appointment.id,
            action: 'NOTE_ADDED',
            performedBy: req.user ? req.user.id : null,
            notes,
          },
        });
      }

      return res.status(200).json({
        success: true,
        data: appointment,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Cancel an appointment
   */
  static async cancel(req, res, next) {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const userId = req.user ? req.user.id : null;

      const result = await QueueService.cancelAppointment(id, userId, reason);

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AppointmentController;
