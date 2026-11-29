const prisma = require('../config/database');
const { z } = require('zod');

const departmentSchema = z.object({
  name: z.string().min(2),
  hospitalId: z.string().uuid(),
});

class DepartmentController {
  static async getAll(req, res, next) {
    try {
      const { hospitalId } = req.query;
      const departments = await prisma.department.findMany({
        where: hospitalId ? { hospitalId } : undefined,
        include: {
          hospital: { select: { id: true, name: true } },
          doctors: true,
          _count: { select: { doctors: true } },
        },
        orderBy: { name: 'asc' },
      });

      return res.status(200).json({
        success: true,
        data: departments,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getById(req, res, next) {
    try {
      const { id } = req.params;
      const department = await prisma.department.findUnique({
        where: { id },
        include: {
          hospital: true,
          doctors: true,
        },
      });

      if (!department) {
        return res.status(404).json({ success: false, error: 'Department not found' });
      }

      return res.status(200).json({
        success: true,
        data: department,
      });
    } catch (err) {
      next(err);
    }
  }

  static async create(req, res, next) {
    try {
      const validated = departmentSchema.parse(req.body);
      const department = await prisma.department.create({
        data: validated,
        include: { hospital: true },
      });

      return res.status(201).json({
        success: true,
        data: department,
      });
    } catch (err) {
      next(err);
    }
  }

  static async update(req, res, next) {
    try {
      const { id } = req.params;
      const validated = departmentSchema.partial().parse(req.body);
      const department = await prisma.department.update({
        where: { id },
        data: validated,
        include: { hospital: true },
      });

      return res.status(200).json({
        success: true,
        data: department,
      });
    } catch (err) {
      next(err);
    }
  }

  static async delete(req, res, next) {
    try {
      const { id } = req.params;
      await prisma.department.delete({
        where: { id },
      });

      return res.status(200).json({
        success: true,
        data: { message: 'Department deleted successfully' },
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = DepartmentController;
