const prisma = require('../config/database');
const QueueService = require('../services/queue.service');

class AnalyticsController {
  /**
   * Daily OPD Queue & Throughput Analytics
   */
  static async getDaily(req, res, next) {
    try {
      const { date, hospitalId, doctorId } = req.query;
      const targetDate = QueueService.normalizeDate(date);

      const where = {
        appointmentDate: targetDate,
      };

      if (hospitalId) where.hospitalId = hospitalId;
      if (doctorId) where.doctorId = doctorId;

      const appointments = await prisma.appointment.findMany({
        where,
        include: {
          doctor: {
            select: { id: true, name: true, specialization: true, avgConsultationMinutes: true },
          },
        },
      });

      const totalTokens = appointments.length;
      const completed = appointments.filter((a) => a.status === 'COMPLETED').length;
      const inConsultation = appointments.filter((a) => a.status === 'IN_CONSULTATION').length;
      const waiting = appointments.filter((a) => a.status === 'WAITING' || a.status === 'CALLED').length;
      const skipped = appointments.filter((a) => a.status === 'SKIPPED').length;
      const cancelled = appointments.filter((a) => a.status === 'CANCELLED').length;

      const onlineCount = appointments.filter((a) => a.source === 'ONLINE').length;
      const offlineCount = appointments.filter((a) => a.source === 'OFFLINE').length;

      // Group by doctor
      const doctorBreakdown = {};
      appointments.forEach((appt) => {
        const dId = appt.doctorId;
        if (!doctorBreakdown[dId]) {
          doctorBreakdown[dId] = {
            doctorId: dId,
            doctorName: appt.doctor.name,
            specialization: appt.doctor.specialization,
            total: 0,
            completed: 0,
            waiting: 0,
            skipped: 0,
            cancelled: 0,
          };
        }
        doctorBreakdown[dId].total++;
        if (appt.status === 'COMPLETED') doctorBreakdown[dId].completed++;
        if (appt.status === 'WAITING' || appt.status === 'CALLED' || appt.status === 'IN_CONSULTATION') doctorBreakdown[dId].waiting++;
        if (appt.status === 'SKIPPED') doctorBreakdown[dId].skipped++;
        if (appt.status === 'CANCELLED') doctorBreakdown[dId].cancelled++;
      });

      // Completion rate
      const activeTotal = totalTokens - cancelled;
      const completionRate = activeTotal > 0 ? Math.round((completed / activeTotal) * 100) : 0;

      return res.status(200).json({
        success: true,
        data: {
          date: targetDate.toISOString().split('T')[0],
          summary: {
            totalTokens,
            completed,
            inConsultation,
            waiting,
            skipped,
            cancelled,
            completionRate: `${completionRate}%`,
          },
          sources: {
            online: onlineCount,
            offline: offlineCount,
          },
          doctors: Object.values(doctorBreakdown),
        },
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AnalyticsController;
