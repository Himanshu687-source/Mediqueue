const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('--- Starting MediQueue Database Seeding ---');

  // Clean existing data in reverse order of foreign key dependencies
  await prisma.auditLog.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.user.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.department.deleteMany();
  await prisma.hospital.deleteMany();

  console.log('Cleaned old records.');

  // 1. Create Hospital
  const hospital = await prisma.hospital.create({
    data: {
      name: 'City General Hospital',
      address: '742 Evergreen Medical Park, Central City, CC 10023',
      phone: '+1 (555) 234-5678',
    },
  });
  console.log(`Created Hospital: ${hospital.name} (${hospital.id})`);

  // 2. Create Departments
  const deptGeneral = await prisma.department.create({
    data: {
      name: 'General Medicine',
      hospitalId: hospital.id,
    },
  });

  const deptCardio = await prisma.department.create({
    data: {
      name: 'Cardiology',
      hospitalId: hospital.id,
    },
  });
  console.log('Created Departments: General Medicine, Cardiology');

  // 3. Create 3 Doctors
  const doctorJenkins = await prisma.doctor.create({
    data: {
      name: 'Dr. Sarah Jenkins',
      specialization: 'Senior Cardiologist & Interventionalist',
      departmentId: deptCardio.id,
      hospitalId: hospital.id,
      avgConsultationMinutes: 15,
    },
  });

  const doctorKumar = await prisma.doctor.create({
    data: {
      name: 'Dr. Rajesh Kumar',
      specialization: 'Chief Consultant - Internal Medicine',
      departmentId: deptGeneral.id,
      hospitalId: hospital.id,
      avgConsultationMinutes: 10,
    },
  });

  const doctorWatson = await prisma.doctor.create({
    data: {
      name: 'Dr. Emily Watson',
      specialization: 'Family Medicine & Preventive Healthcare',
      departmentId: deptGeneral.id,
      hospitalId: hospital.id,
      avgConsultationMinutes: 12,
    },
  });
  console.log('Created Doctors: Dr. Jenkins, Dr. Kumar, Dr. Watson');

  // 4. Create Users (Admin, Receptionist, Doctors)
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const receptionistPasswordHash = await bcrypt.hash('Reception@123', 10);
  const doctorPasswordHash = await bcrypt.hash('Doctor@123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@mediqueue.com',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      hospitalId: hospital.id,
    },
  });

  const receptionist = await prisma.user.create({
    data: {
      email: 'reception@mediqueue.com',
      passwordHash: receptionistPasswordHash,
      role: 'RECEPTIONIST',
      hospitalId: hospital.id,
    },
  });

  const userDoctorJenkins = await prisma.user.create({
    data: {
      email: 'dr.jenkins@mediqueue.com',
      passwordHash: doctorPasswordHash,
      role: 'DOCTOR',
      doctorId: doctorJenkins.id,
      hospitalId: hospital.id,
    },
  });

  const userDoctorKumar = await prisma.user.create({
    data: {
      email: 'dr.kumar@mediqueue.com',
      passwordHash: doctorPasswordHash,
      role: 'DOCTOR',
      doctorId: doctorKumar.id,
      hospitalId: hospital.id,
    },
  });

  console.log('Created Users: Admin, Receptionist, 2 Doctor accounts');

  // 5. Create 5 Patients
  const patientsData = [
    { name: 'John Doe', phone: '9876543210', age: 45, gender: 'Male' },
    { name: 'Mary Smith', phone: '9876543211', age: 32, gender: 'Female' },
    { name: 'Robert Brown', phone: '9876543212', age: 58, gender: 'Male' },
    { name: 'Emily Clark', phone: '9876543213', age: 24, gender: 'Female' },
    { name: 'Michael Green', phone: '9876543214', age: 67, gender: 'Male' },
  ];

  const patients = [];
  for (const p of patientsData) {
    const created = await prisma.patient.create({ data: p });
    patients.push(created);
  }
  console.log(`Created ${patients.length} patients.`);

  // 6. Create 10 sample appointments for Today
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const appointmentsSeed = [
    // Dr. Jenkins (Cardiology) Queue
    {
      patientId: patients[0].id,
      doctorId: doctorJenkins.id,
      hospitalId: hospital.id,
      tokenNumber: 1,
      source: 'OFFLINE',
      status: 'COMPLETED',
      appointmentDate: today,
    },
    {
      patientId: patients[1].id,
      doctorId: doctorJenkins.id,
      hospitalId: hospital.id,
      tokenNumber: 2,
      source: 'ONLINE',
      status: 'IN_CONSULTATION',
      appointmentDate: today,
    },
    {
      patientId: patients[2].id,
      doctorId: doctorJenkins.id,
      hospitalId: hospital.id,
      tokenNumber: 3,
      source: 'OFFLINE',
      status: 'CALLED',
      appointmentDate: today,
    },
    {
      patientId: patients[3].id,
      doctorId: doctorJenkins.id,
      hospitalId: hospital.id,
      tokenNumber: 4,
      source: 'ONLINE',
      status: 'WAITING',
      appointmentDate: today,
    },
    {
      patientId: patients[4].id,
      doctorId: doctorJenkins.id,
      hospitalId: hospital.id,
      tokenNumber: 5,
      source: 'OFFLINE',
      status: 'SKIPPED',
      appointmentDate: today,
    },

    // Dr. Kumar (General Medicine) Queue
    {
      patientId: patients[2].id,
      doctorId: doctorKumar.id,
      hospitalId: hospital.id,
      tokenNumber: 1,
      source: 'OFFLINE',
      status: 'COMPLETED',
      appointmentDate: today,
    },
    {
      patientId: patients[3].id,
      doctorId: doctorKumar.id,
      hospitalId: hospital.id,
      tokenNumber: 2,
      source: 'ONLINE',
      status: 'IN_CONSULTATION',
      appointmentDate: today,
    },
    {
      patientId: patients[0].id,
      doctorId: doctorKumar.id,
      hospitalId: hospital.id,
      tokenNumber: 3,
      source: 'OFFLINE',
      status: 'WAITING',
      appointmentDate: today,
    },
    {
      patientId: patients[1].id,
      doctorId: doctorKumar.id,
      hospitalId: hospital.id,
      tokenNumber: 4,
      source: 'ONLINE',
      status: 'WAITING',
      appointmentDate: today,
    },
    {
      patientId: patients[4].id,
      doctorId: doctorKumar.id,
      hospitalId: hospital.id,
      tokenNumber: 5,
      source: 'ONLINE',
      status: 'WAITING',
      appointmentDate: today,
    },
  ];

  for (const appt of appointmentsSeed) {
    const createdAppt = await prisma.appointment.create({ data: appt });
    await prisma.auditLog.create({
      data: {
        appointmentId: createdAppt.id,
        action: 'INITIAL_SEED',
        performedBy: admin.id,
        notes: `Seeded token #${createdAppt.tokenNumber} with status ${createdAppt.status}`,
      },
    });
  }

  console.log('Seeded 10 appointments with audit logs.');
  console.log('--- Database Seeding Completed Successfully ---');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
