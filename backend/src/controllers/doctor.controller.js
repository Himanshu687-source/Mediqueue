const prisma = require('../config/database');
const { z } = require('zod');

const doctorSchema = z.object({
  name: z.string().min(2),
  specialization: z.string().min(2),
  departmentId: z.string().uuid(),
  hospitalId: z.string().uuid(),
  avgConsultationMinutes: z.coerce.number().min(1).default(10),
});

class DoctorController {
  static async getAll(req, res, next) {
    try {
      const { hospitalId, departmentId } = req.query;

      const where = {};
      if (hospitalId) where.hospitalId = hospitalId;
      if (departmentId) where.departmentId = departmentId;

      const doctors = await prisma.doctor.findMany({
        where,
        include: {
          department: { select: { id: true, name: true } },
          hospital: { select: { id: true, name: true } },
          _count: {
            select: { appointments: true },
          },
        },
        orderBy: { name: 'asc' },
      });

      return res.status(200).json({
        success: true,
        data: doctors,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getById(req, res, next) {
    try {
      const { id } = req.params;
      const doctor = await prisma.doctor.findUnique({
        where: { id },
        include: {
          department: true,
          hospital: true,
          users: {
            select: { id: true, email: true, role: true },
          },
        },
      });

      if (!doctor) {
        return res.status(404).json({ success: false, error: 'Doctor not found' });
      }

      return res.status(200).json({
        success: true,
        data: doctor,
      });
    } catch (err) {
      next(err);
    }
  }

  static async create(req, res, next) {
    try {
      const validated = doctorSchema.parse(req.body);
      const doctor = await prisma.doctor.create({
        data: validated,
        include: {
          department: true,
          hospital: true,
        },
      });

      return res.status(201).json({
        success: true,
        data: doctor,
      });
    } catch (err) {
      next(err);
    }
  }

  static async update(req, res, next) {
    try {
      const { id } = req.params;
      const validated = doctorSchema.partial().parse(req.body);
      const doctor = await prisma.doctor.update({
        where: { id },
        data: validated,
        include: {
          department: true,
          hospital: true,
        },
      });

      return res.status(200).json({
        success: true,
        data: doctor,
      });
    } catch (err) {
      next(err);
    }
  }

  static async delete(req, res, next) {
    try {
      const { id } = req.params;
      await prisma.doctor.delete({
        where: { id },
      });

      return res.status(200).json({
        success: true,
        data: { message: 'Doctor deleted successfully' },
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = DoctorController;
