/**
 * Standalone Database Seed Script
 * Can be run directly via `node scripts/seed.mjs`
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dns from 'node:dns';

try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {}

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ai-attendance-system';
const SCHOOL = 'Rajkiya Madhyamik Vidyalaya, Rampur';

async function main() {
  console.log('Connecting to MongoDB at:', MONGODB_URI);
  await mongoose.connect(MONGODB_URI);
  console.log('Connected successfully!');

  const db = mongoose.connection.db;

  // 1. Seed Admin User
  const usersColl = db.collection('users');
  const salt = await bcrypt.genSalt(10);
  const adminPasswordHash = await bcrypt.hash('admin123', salt);
  const teacherPasswordHash = await bcrypt.hash('teacher123', salt);

  await usersColl.updateOne(
    { email: 'admin@school.edu' },
    {
      $set: {
        name: 'Headmaster Rajesh Verma',
        email: 'admin@school.edu',
        password: adminPasswordHash,
        role: 'admin',
        school: SCHOOL,
        phone: '9876500001',
        isActive: true,
        updatedAt: new Date(),
      },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true }
  );

  const teacherUsers = [
    { name: 'Sunita Devi', email: 'teacher@school.edu', phone: '9876500002', assignedClasses: ['Class 5-A', 'Class 5-B'] },
    { name: 'Vikram Singh', email: 'vikram.singh@school.edu', phone: '9876500003', assignedClasses: ['Class 6-A'] },
    { name: 'Anita Sharma', email: 'anita.sharma@school.edu', phone: '9876500004', assignedClasses: ['Class 7-A'] },
  ];

  for (const t of teacherUsers) {
    await usersColl.updateOne(
      { email: t.email },
      {
        $set: {
          name: t.name,
          email: t.email,
          password: teacherPasswordHash,
          role: 'teacher',
          school: SCHOOL,
          phone: t.phone,
          assignedClasses: t.assignedClasses,
          isActive: true,
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true }
    );
  }
  console.log('Users seeded!');

  // 2. Seed Teachers Collection
  const teachersColl = db.collection('teachers');
  const teacherProfiles = [
    { teacherId: 'TCH-001', name: 'Sunita Devi', email: 'teacher@school.edu', phone: '9876500002', assignedClasses: ['Class 5-A', 'Class 5-B'], qualification: 'M.A., B.Ed' },
    { teacherId: 'TCH-002', name: 'Vikram Singh', email: 'vikram.singh@school.edu', phone: '9876500003', assignedClasses: ['Class 6-A'], qualification: 'B.Sc., B.Ed' },
    { teacherId: 'TCH-003', name: 'Anita Sharma', email: 'anita.sharma@school.edu', phone: '9876500004', assignedClasses: ['Class 7-A'], qualification: 'M.Sc., B.Ed' },
  ];

  for (const tp of teacherProfiles) {
    await teachersColl.updateOne(
      { teacherId: tp.teacherId },
      {
        $set: {
          ...tp,
          school: SCHOOL,
          isActive: true,
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true }
    );
  }
  console.log('Teachers profile seeded!');

  // 3. Seed Classes
  const classesColl = db.collection('classes');
  const classList = [
    { name: 'Class 5', section: 'A', roomNumber: 'Room 101', capacity: 40 },
    { name: 'Class 5', section: 'B', roomNumber: 'Room 102', capacity: 40 },
    { name: 'Class 6', section: 'A', roomNumber: 'Room 201', capacity: 45 },
    { name: 'Class 7', section: 'A', roomNumber: 'Room 202', capacity: 45 },
  ];

  for (const cl of classList) {
    await classesColl.updateOne(
      { name: cl.name, section: cl.section, academicYear: '2026-2027', school: SCHOOL },
      {
        $set: {
          ...cl,
          academicYear: '2026-2027',
          school: SCHOOL,
          isActive: true,
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true }
    );
  }
  console.log('Classes seeded!');

  // 4. Seed Students
  const studentsColl = db.collection('students');
  const sampleStudents = [
    { studentId: 'STU-05A-01', name: 'Aarav Sharma', fatherName: 'Ramesh Sharma', class: 'Class 5', section: 'A', age: 10, gender: 'male', contactNumber: '9876543201', address: 'Ward 1, Rampur' },
    { studentId: 'STU-05A-02', name: 'Priya Verma', fatherName: 'Dinesh Verma', class: 'Class 5', section: 'A', age: 10, gender: 'female', contactNumber: '9876543202', address: 'Ward 2, Rampur' },
    { studentId: 'STU-05A-03', name: 'Rahul Singh', fatherName: 'Mahesh Singh', class: 'Class 5', section: 'A', age: 11, gender: 'male', contactNumber: '9876543203', address: 'Kisan Basti, Rampur' },
    { studentId: 'STU-05A-04', name: 'Sneha Patel', fatherName: 'Bhagwan Patel', class: 'Class 5', section: 'A', age: 10, gender: 'female', contactNumber: '9876543204', address: 'Gram Purva' },
    { studentId: 'STU-05A-05', name: 'Amit Kumar', fatherName: 'Rajendra Kumar', class: 'Class 5', section: 'A', age: 10, gender: 'male', contactNumber: '9876543205', address: 'Ward 3, Rampur' },
    { studentId: 'STU-05A-06', name: 'Divya Kumari', fatherName: 'Surendra Nath', class: 'Class 5', section: 'A', age: 10, gender: 'female', contactNumber: '9876543206', address: 'Purana Bazar, Rampur' },

    { studentId: 'STU-05B-01', name: 'Kavita Mishra', fatherName: 'Santosh Mishra', class: 'Class 5', section: 'B', age: 10, gender: 'female', contactNumber: '9876543207', address: 'Mandir Marg, Rampur' },
    { studentId: 'STU-05B-02', name: 'Rohan Gupta', fatherName: 'Gopal Gupta', class: 'Class 5', section: 'B', age: 11, gender: 'male', contactNumber: '9876543208', address: 'Station Road, Rampur' },
    { studentId: 'STU-05B-03', name: 'Anjali Yadav', fatherName: 'Subhash Yadav', class: 'Class 5', section: 'B', age: 10, gender: 'female', contactNumber: '9876543209', address: 'Panchayat Bhavan' },
    { studentId: 'STU-05B-04', name: 'Manish Rawat', fatherName: 'Kishan Rawat', class: 'Class 5', section: 'B', age: 10, gender: 'male', contactNumber: '9876543210', address: 'Ward 4, Rampur' },
    { studentId: 'STU-05B-05', name: 'Geeta Meena', fatherName: 'Harish Meena', class: 'Class 5', section: 'B', age: 11, gender: 'female', contactNumber: '9876543211', address: 'Dhani Rampur' },
    { studentId: 'STU-05B-06', name: 'Suraj Pal', fatherName: 'Moti Ram', class: 'Class 5', section: 'B', age: 10, gender: 'male', contactNumber: '9876543212', address: 'Neem Chauraha' },

    { studentId: 'STU-06A-01', name: 'Suresh Nair', fatherName: 'Gopinath Nair', class: 'Class 6', section: 'A', age: 11, gender: 'male', contactNumber: '9876543213', address: 'Post Office Lane' },
    { studentId: 'STU-06A-02', name: 'Meena Pillai', fatherName: 'Anil Pillai', class: 'Class 6', section: 'A', age: 12, gender: 'female', contactNumber: '9876543214', address: 'School Road' },
    { studentId: 'STU-06A-03', name: 'Vijay Reddy', fatherName: 'Venkat Reddy', class: 'Class 6', section: 'A', age: 11, gender: 'male', contactNumber: '9876543215', address: 'Canal Colony' },
    { studentId: 'STU-06A-04', name: 'Pooja Thakur', fatherName: 'Pradeep Thakur', class: 'Class 6', section: 'A', age: 11, gender: 'female', contactNumber: '9876543216', address: 'Thakur Tola' },
    { studentId: 'STU-06A-05', name: 'Deepak Joshi', fatherName: 'Haridutt Joshi', class: 'Class 6', section: 'A', age: 12, gender: 'male', contactNumber: '9876543217', address: 'Pahari Dhani' },
    { studentId: 'STU-06A-06', name: 'Sunita Chauhan', fatherName: 'Bhopal Singh', class: 'Class 6', section: 'A', age: 11, gender: 'female', contactNumber: '9876543218', address: 'Kila Mohalla' },

    { studentId: 'STU-07A-01', name: 'Arjun Das', fatherName: 'Birendra Das', class: 'Class 7', section: 'A', age: 12, gender: 'male', contactNumber: '9876543219', address: 'Nadi Kinara' },
    { studentId: 'STU-07A-02', name: 'Kajal Sahni', fatherName: 'Manoj Sahni', class: 'Class 7', section: 'A', age: 13, gender: 'female', contactNumber: '9876543220', address: 'Bazar Mohalla' },
    { studentId: 'STU-07A-03', name: 'Gaurav Dubey', fatherName: 'Ramanand Dubey', class: 'Class 7', section: 'A', age: 12, gender: 'male', contactNumber: '9876543221', address: 'Shiv Mandir' },
    { studentId: 'STU-07A-04', name: 'Ritu Sen', fatherName: 'Prabhat Sen', class: 'Class 7', section: 'A', age: 12, gender: 'female', contactNumber: '9876543222', address: 'Hospital Road' },
    { studentId: 'STU-07A-05', name: 'Sachin Prajapati', fatherName: 'Kanhaiya Lal', class: 'Class 7', section: 'A', age: 13, gender: 'male', contactNumber: '9876543223', address: 'Kumbhar Wada' },
    { studentId: 'STU-07A-06', name: 'Monika Lodhi', fatherName: 'Bhagwan Das', class: 'Class 7', section: 'A', age: 12, gender: 'female', contactNumber: '9876543224', address: 'Gram Panchayat' },
  ];

  const studentMap = new Map();
  for (const s of sampleStudents) {
    const res = await studentsColl.findOneAndUpdate(
      { studentId: s.studentId },
      {
        $set: {
          ...s,
          school: SCHOOL,
          isActive: true,
          photoUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${s.studentId}`,
          updatedAt: new Date(),
        },
        $setOnInsert: { enrollmentDate: new Date(), createdAt: new Date() },
      },
      { upsert: true, returnDocument: 'after' }
    );
    studentMap.set(s.studentId, res);
  }
  console.log('Students seeded!');

  // 5. Seed Attendance Sessions & Records (Past 14 Days)
  const sessionsColl = db.collection('attendancesessions');
  const recordsColl = db.collection('attendancerecords');
  const teacherUser = await usersColl.findOne({ email: 'teacher@school.edu' });

  for (let d = 13; d >= 0; d--) {
    const dateObj = new Date();
    dateObj.setDate(dateObj.getDate() - d);
    if (dateObj.getDay() === 0) continue; // Skip Sunday

    const dateStr = dateObj.toISOString().split('T')[0];

    for (const cl of classList) {
      const classStudents = sampleStudents.filter((s) => s.class === cl.name && s.section === cl.section);
      const sessionId = `seed_${cl.name.replace(/\s+/g, '')}_${cl.section}_${dateStr}`;

      let present = 0;
      let absent = 0;
      let late = 0;

      for (let i = 0; i < classStudents.length; i++) {
        const studentInfo = classStudents[i];
        const studentDoc = studentMap.get(studentInfo.studentId);
        const rand = (studentInfo.studentId.charCodeAt(studentInfo.studentId.length - 1) + d) % 10;
        let status = 'present';

        if (studentInfo.studentId === 'STU-05A-05' && d % 2 === 0) {
          status = 'absent';
        } else if (rand === 0) {
          status = 'absent';
        } else if (rand === 1) {
          status = 'late';
        }

        if (status === 'present') present++;
        else if (status === 'absent') absent++;
        else if (status === 'late') late++;

        await recordsColl.updateOne(
          { date: dateStr, studentId: studentDoc._id, sessionId },
          {
            $set: {
              sessionId,
              studentId: studentDoc._id,
              date: dateStr,
              class: cl.name,
              section: cl.section,
              status,
              aiMatched: true,
              confidence: 0.88 + (i % 8) * 0.01,
              manualOverride: false,
              verifiedByTeacher: true,
              school: SCHOOL,
              updatedAt: new Date(),
            },
            $setOnInsert: { createdAt: new Date() },
          },
          { upsert: true }
        );
      }

      await sessionsColl.updateOne(
        { sessionId },
        {
          $set: {
            sessionId,
            date: dateStr,
            class: cl.name,
            section: cl.section,
            sessionType: 'morning',
            markedBy: teacherUser?._id,
            status: 'confirmed',
            aiAssisted: true,
            totalPresent: present,
            totalAbsent: absent,
            totalLate: late,
            totalStudents: classStudents.length,
            school: SCHOOL,
            isSynced: true,
            markedAt: dateObj,
            confirmedAt: dateObj,
            updatedAt: new Date(),
          },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true }
      );
    }
  }
  console.log('Attendance history seeded!');

  await mongoose.disconnect();
  console.log('Seed completed successfully!');
}

main().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
