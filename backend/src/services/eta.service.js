/**
 * ETA Calculation Service
 * Calculates dynamic estimated wait times based on doctor avg consultation time,
 * current consultation duration, and count of patients ahead in line.
 */
class EtaService {
  /**
   * Calculate wait time for a specific appointment or target position
   * @param {Object} params
   * @param {number} params.avgConsultationMinutes - Average minutes per consultation
   * @param {number} params.waitingPatientsAhead - Number of WAITING patients ahead
   * @param {Object|null} params.currentConsultation - Appointment currently IN_CONSULTATION
   * @returns {Object} { estimatedWaitMinutes, formattedWaitTime, estimatedCallTime }
   */
  static calculateWaitTime({ avgConsultationMinutes = 10, waitingPatientsAhead = 0, currentConsultation = null }) {
    const avgMinutes = Number(avgConsultationMinutes) || 10;
    let currentPatientRemainingMinutes = 0;

    if (currentConsultation && currentConsultation.updatedAt) {
      const elapsedMinutes = Math.floor((Date.now() - new Date(currentConsultation.updatedAt).getTime()) / 60000);
      currentPatientRemainingMinutes = Math.max(2, avgMinutes - elapsedMinutes);
    } else if (currentConsultation) {
      currentPatientRemainingMinutes = Math.round(avgMinutes / 2);
    }

    const estimatedWaitMinutes = Math.max(0, (waitingPatientsAhead * avgMinutes) + currentPatientRemainingMinutes);

    const callDate = new Date(Date.now() + estimatedWaitMinutes * 60000);
    const formattedCallTime = callDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    let formattedWaitTime;
    if (estimatedWaitMinutes <= 0) {
      formattedWaitTime = 'Ready now / Next in line';
    } else if (estimatedWaitMinutes < 60) {
      formattedWaitTime = `~${estimatedWaitMinutes} mins`;
    } else {
      const hrs = Math.floor(estimatedWaitMinutes / 60);
      const mins = estimatedWaitMinutes % 60;
      formattedWaitTime = mins > 0 ? `~${hrs}h ${mins}m` : `~${hrs} hours`;
    }

    return {
      estimatedWaitMinutes,
      formattedWaitTime,
      estimatedCallTime: formattedCallTime,
    };
  }
}

module.exports = EtaService;
