const QueueService = require('../services/queue.service');

class QueueController {
  /**
   * Get full queue list for a doctor
   */
  static async getQueue(req, res, next) {
    try {
      const { doctorId } = req.params;
      const { date } = req.query;

      const queue = await QueueService.getDoctorQueue(doctorId, date);

      return res.status(200).json({
        success: true,
        data: queue,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get high-level queue status (current token, next 3-5 tokens, wait count, ETA)
   */
  static async getQueueStatus(req, res, next) {
    try {
      const { doctorId } = req.params;
      const { date } = req.query;

      const status = await QueueService.getDoctorQueueStatus(doctorId, date);

      return res.status(200).json({
        success: true,
        data: status,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Doctor Action: CALL Next or specific appointment
   */
  static async call(req, res, next) {
    try {
      const { doctorId } = req.params;
      const { appointmentId } = req.body;
      const userId = req.user ? req.user.id : null;

      const result = await QueueService.callPatient(doctorId, appointmentId, userId);

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Doctor Action: START Consultation
   */
  static async start(req, res, next) {
    try {
      const { doctorId } = req.params;
      const { appointmentId } = req.body;
      const userId = req.user ? req.user.id : null;

      const result = await QueueService.startConsultation(doctorId, appointmentId, userId);

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Doctor Action: COMPLETE Consultation
   */
  static async complete(req, res, next) {
    try {
      const { doctorId } = req.params;
      const { appointmentId } = req.body;
      const userId = req.user ? req.user.id : null;

      const result = await QueueService.completeConsultation(doctorId, appointmentId, userId);

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Doctor Action: SKIP Patient
   */
  static async skip(req, res, next) {
    try {
      const { doctorId } = req.params;
      const { appointmentId } = req.body;
      const userId = req.user ? req.user.id : null;

      const result = await QueueService.skipPatient(doctorId, appointmentId, userId);

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Action: CANCEL Appointment from Queue
   */
  static async cancel(req, res, next) {
    try {
      const { appointmentId, reason } = req.body;
      const userId = req.user ? req.user.id : null;

      const result = await QueueService.cancelAppointment(appointmentId, userId, reason);

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Action: RECALL Skipped patient back to waiting queue
   */
  static async recall(req, res, next) {
    try {
      const { appointmentId } = req.body;
      const userId = req.user ? req.user.id : null;

      const result = await QueueService.recallPatient(appointmentId, userId);

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = QueueController;
