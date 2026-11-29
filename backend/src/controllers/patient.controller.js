const prisma = require('../config/database');
const { z } = require('zod');

const patientSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(8),
  age: z.coerce.number().min(0).max(120),
  gender: z.string().min(1),
});

class PatientController {
  static async getAll(req, res, next) {
    try {
      const { search } = req.query;
      const where = {};

      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search } },
        ];
      }

      const patients = await prisma.patient.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 50,
      });

      return res.status(200).json({
        success: true,
        data: patients,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getById(req, res, next) {
    try {
      const { id } = req.params;
      const patient = await prisma.patient.findUnique({
        where: { id },
        include: {
          appointments: {
            include: {
              doctor: true,
              hospital: true,
            },
            orderBy: { appointmentDate: 'desc' },
          },
        },
      });

      if (!patient) {
        return res.status(404).json({ success: false, error: 'Patient not found' });
      }

      return res.status(200).json({
        success: true,
        data: patient,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getByPhone(req, res, next) {
    try {
      const { phone } = req.query;
      if (!phone) {
        return res.status(400).json({ success: false, error: 'Phone query parameter required' });
      }

      const patient = await prisma.patient.findFirst({
        where: { phone: String(phone) },
        include: {
          appointments: {
            orderBy: { createdAt: 'desc' },
            take: 5,
          },
        },
      });

      return res.status(200).json({
        success: true,
        data: patient,
      });
    } catch (err) {
      next(err);
    }
  }

  static async create(req, res, next) {
    try {
      const validated = patientSchema.parse(req.body);

      // Upsert: return existing if matching phone
      let patient = await prisma.patient.findFirst({
        where: { phone: validated.phone },
      });

      if (patient) {
        patient = await prisma.patient.update({
          where: { id: patient.id },
          data: validated,
        });
      } else {
        patient = await prisma.patient.create({
          data: validated,
        });
      }

      return res.status(201).json({
        success: true,
        data: patient,
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = PatientController;
