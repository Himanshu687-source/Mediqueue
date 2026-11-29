const prisma = require('../config/database');
const { z } = require('zod');

const hospitalSchema = z.object({
  name: z.string().min(2),
  address: z.string().min(5),
  phone: z.string().min(5),
});

class HospitalController {
  static async getAll(req, res, next) {
    try {
      const hospitals = await prisma.hospital.findMany({
        include: {
          departments: true,
          _count: {
            select: { doctors: true, appointments: true },
          },
        },
        orderBy: { name: 'asc' },
      });

      return res.status(200).json({
        success: true,
        data: hospitals,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getById(req, res, next) {
    try {
      const { id } = req.params;
      const hospital = await prisma.hospital.findUnique({
        where: { id },
        include: {
          departments: {
            include: {
              doctors: true,
            },
          },
          doctors: true,
        },
      });

      if (!hospital) {
        return res.status(404).json({ success: false, error: 'Hospital not found' });
      }

      return res.status(200).json({
        success: true,
        data: hospital,
      });
    } catch (err) {
      next(err);
    }
  }

  static async create(req, res, next) {
    try {
      const validated = hospitalSchema.parse(req.body);
      const hospital = await prisma.hospital.create({
        data: validated,
      });

      return res.status(201).json({
        success: true,
        data: hospital,
      });
    } catch (err) {
      next(err);
    }
  }

  static async update(req, res, next) {
    try {
      const { id } = req.params;
      const validated = hospitalSchema.partial().parse(req.body);
      const hospital = await prisma.hospital.update({
        where: { id },
        data: validated,
      });

      return res.status(200).json({
        success: true,
        data: hospital,
      });
    } catch (err) {
      next(err);
    }
  }

  static async delete(req, res, next) {
    try {
      const { id } = req.params;
      await prisma.hospital.delete({
        where: { id },
      });

      return res.status(200).json({
        success: true,
        data: { message: 'Hospital deleted successfully' },
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = HospitalController;
