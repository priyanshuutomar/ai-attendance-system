/**
 * API Route: POST /api/seed
 * Populates MongoDB Atlas with rich, realistic data for rural schools:
 * - Admin and Teachers
 * - Classes and Sections
 * - Enrolled Students with full profiles and avatars
 * - 14 Days of realistic attendance records & sessions
 */

import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import Teacher from '@/models/Teacher';
import Class from '@/models/Class';
import Student from '@/models/Student';
import AttendanceSession from '@/models/AttendanceSession';
import AttendanceRecord from '@/models/AttendanceRecord';
import { generateUUID } from '@/lib/utils';

const SCHOOL = 'Rajkiya Madhyamik Vidyalaya, Rampur';

const SAMPLE_STUDENTS = [
  // Class 5 - A
  { studentId: 'STU-05A-01', name: 'Aarav Sharma', fatherName: 'Ramesh Sharma', class: 'Class 5', section: 'A', age: 10, gender: 'male', contactNumber: '9876543201', address: 'Ward 1, Rampur' },
  { studentId: 'STU-05A-02', name: 'Priya Verma', fatherName: 'Dinesh Verma', class: 'Class 5', section: 'A', age: 10, gender: 'female', contactNumber: '9876543202', address: 'Ward 2, Rampur' },
  { studentId: 'STU-05A-03', name: 'Rahul Singh', fatherName: 'Mahesh Singh', class: 'Class 5', section: 'A', age: 11, gender: 'male', contactNumber: '9876543203', address: 'Kisan Basti, Rampur' },
  { studentId: 'STU-05A-04', name: 'Sneha Patel', fatherName: 'Bhagwan Patel', class: 'Class 5', section: 'A', age: 10, gender: 'female', contactNumber: '9876543204', address: 'Gram Purva' },
  { studentId: 'STU-05A-05', name: 'Amit Kumar', fatherName: 'Rajendra Kumar', class: 'Class 5', section: 'A', age: 10, gender: 'male', contactNumber: '9876543205', address: 'Ward 3, Rampur' },
  { studentId: 'STU-05A-06', name: 'Divya Kumari', fatherName: 'Surendra Nath', class: 'Class 5', section: 'A', age: 10, gender: 'female', contactNumber: '9876543206', address: 'Purana Bazar, Rampur' },

  // Class 5 - B
  { studentId: 'STU-05B-01', name: 'Kavita Mishra', fatherName: 'Santosh Mishra', class: 'Class 5', section: 'B', age: 10, gender: 'female', contactNumber: '9876543207', address: 'Mandir Marg, Rampur' },
  { studentId: 'STU-05B-02', name: 'Rohan Gupta', fatherName: 'Gopal Gupta', class: 'Class 5', section: 'B', age: 11, gender: 'male', contactNumber: '9876543208', address: 'Station Road, Rampur' },
  { studentId: 'STU-05B-03', name: 'Anjali Yadav', fatherName: 'Subhash Yadav', class: 'Class 5', section: 'B', age: 10, gender: 'female', contactNumber: '9876543209', address: 'Panchayat Bhavan' },
  { studentId: 'STU-05B-04', name: 'Manish Rawat', fatherName: 'Kishan Rawat', class: 'Class 5', section: 'B', age: 10, gender: 'male', contactNumber: '9876543210', address: 'Ward 4, Rampur' },
  { studentId: 'STU-05B-05', name: 'Geeta Meena', fatherName: 'Harish Meena', class: 'Class 5', section: 'B', age: 11, gender: 'female', contactNumber: '9876543211', address: 'Dhani Rampur' },
  { studentId: 'STU-05B-06', name: 'Suraj Pal', fatherName: 'Moti Ram', class: 'Class 5', section: 'B', age: 10, gender: 'male', contactNumber: '9876543212', address: 'Neem Chauraha' },

  // Class 6 - A
  { studentId: 'STU-06A-01', name: 'Suresh Nair', fatherName: 'Gopinath Nair', class: 'Class 6', section: 'A', age: 11, gender: 'male', contactNumber: '9876543213', address: 'Post Office Lane' },
  { studentId: 'STU-06A-02', name: 'Meena Pillai', fatherName: 'Anil Pillai', class: 'Class 6', section: 'A', age: 12, gender: 'female', contactNumber: '9876543214', address: 'School Road' },
  { studentId: 'STU-06A-03', name: 'Vijay Reddy', fatherName: 'Venkat Reddy', class: 'Class 6', section: 'A', age: 11, gender: 'male', contactNumber: '9876543215', address: 'Canal Colony' },
  { studentId: 'STU-06A-04', name: 'Pooja Thakur', fatherName: 'Pradeep Thakur', class: 'Class 6', section: 'A', age: 11, gender: 'female', contactNumber: '9876543216', address: 'Thakur Tola' },
  { studentId: 'STU-06A-05', name: 'Deepak Joshi', fatherName: 'Haridutt Joshi', class: 'Class 6', section: 'A', age: 12, gender: 'male', contactNumber: '9876543217', address: 'Pahari Dhani' },
  { studentId: 'STU-06A-06', name: 'Sunita Chauhan', fatherName: 'Bhopal Singh', class: 'Class 6', section: 'A', age: 11, gender: 'female', contactNumber: '9876543218', address: 'Kila Mohalla' },

  // Class 7 - A
  { studentId: 'STU-07A-01', name: 'Arjun Das', fatherName: 'Birendra Das', class: 'Class 7', section: 'A', age: 12, gender: 'male', contactNumber: '9876543219', address: 'Nadi Kinara' },
  { studentId: 'STU-07A-02', name: 'Kajal Sahni', fatherName: 'Manoj Sahni', class: 'Class 7', section: 'A', age: 13, gender: 'female', contactNumber: '9876543220', address: 'Bazar Mohalla' },
  { studentId: 'STU-07A-03', name: 'Gaurav Dubey', fatherName: 'Ramanand Dubey', class: 'Class 7', section: 'A', age: 12, gender: 'male', contactNumber: '9876543221', address: 'Shiv Mandir' },
  { studentId: 'STU-07A-04', name: 'Ritu Sen', fatherName: 'Prabhat Sen', class: 'Class 7', section: 'A', age: 12, gender: 'female', contactNumber: '9876543222', address: 'Hospital Road' },
  { studentId: 'STU-07A-05', name: 'Sachin Prajapati', fatherName: 'Kanhaiya Lal', class: 'Class 7', section: 'A', age: 13, gender: 'male', contactNumber: '9876543223', address: 'Kumbhar Wada' },
  { studentId: 'STU-07A-06', name: 'Monika Lodhi', fatherName: 'Bhagwan Das', class: 'Class 7', section: 'A', age: 12, gender: 'female', contactNumber: '9876543224', address: 'Gram Panchayat' },
];

export async function POST() {
  try {
    await connectDB();

    // 1. Upsert Admin User
    let adminUser = await User.findOne({ email: 'admin@school.edu' });
    if (!adminUser) {
      adminUser = await User.create({
        name: 'Headmaster Rajesh Verma',
        email: 'admin@school.edu',
        password: 'admin123',
        role: 'admin',
        school: SCHOOL,
        phone: '9876500001',
      });
    }

    // 2. Upsert Teachers
    const teacherConfigs = [
      {
        teacherId: 'TCH-001',
        name: 'Sunita Devi',
        email: 'teacher@school.edu',
        password: 'teacher123',
        phone: '9876500002',
        assignedClasses: ['Class 5-A', 'Class 5-B'],
        qualification: 'M.A., B.Ed',
      },
      {
        teacherId: 'TCH-002',
        name: 'Vikram Singh',
        email: 'vikram.singh@school.edu',
        password: 'teacher123',
        phone: '9876500003',
        assignedClasses: ['Class 6-A'],
        qualification: 'B.Sc., B.Ed (Science & Math)',
      },
      {
        teacherId: 'TCH-003',
        name: 'Anita Sharma',
        email: 'anita.sharma@school.edu',
        password: 'teacher123',
        phone: '9876500004',
        assignedClasses: ['Class 7-A'],
        qualification: 'M.Sc., B.Ed',
      },
    ];

    const teacherDocs: unknown[] = [];
    for (const tc of teacherConfigs) {
      let tUser = await User.findOne({ email: tc.email });
      if (!tUser) {
        tUser = await User.create({
          name: tc.name,
          email: tc.email,
          password: tc.password,
          role: 'teacher',
          school: SCHOOL,
          phone: tc.phone,
          assignedClasses: tc.assignedClasses,
        });
      }

      const tProfile = await Teacher.findOneAndUpdate(
        { teacherId: tc.teacherId },
        {
          teacherId: tc.teacherId,
          name: tc.name,
          email: tc.email,
          phone: tc.phone,
          assignedClasses: tc.assignedClasses,
          qualification: tc.qualification,
          school: SCHOOL,
          userId: tUser._id,
          isActive: true,
        },
        { upsert: true, new: true }
      );
      teacherDocs.push(tProfile);
    }

    // 3. Upsert Classes
    const classConfigs = [
      { name: 'Class 5', section: 'A', roomNumber: 'Room 101', capacity: 40 },
      { name: 'Class 5', section: 'B', roomNumber: 'Room 102', capacity: 40 },
      { name: 'Class 6', section: 'A', roomNumber: 'Room 201', capacity: 45 },
      { name: 'Class 7', section: 'A', roomNumber: 'Room 202', capacity: 45 },
    ];

    for (const cc of classConfigs) {
      await Class.findOneAndUpdate(
        { name: cc.name, section: cc.section, academicYear: '2026-2027', school: SCHOOL },
        {
          name: cc.name,
          section: cc.section,
          academicYear: '2026-2027',
          roomNumber: cc.roomNumber,
          capacity: cc.capacity,
          school: SCHOOL,
          isActive: true,
        },
        { upsert: true, new: true }
      );
    }

    // 4. Upsert Students
    const studentDocs: InstanceType<typeof Student>[] = [];
    for (const s of SAMPLE_STUDENTS) {
      const student = await Student.findOneAndUpdate(
        { studentId: s.studentId },
        {
          ...s,
          school: SCHOOL,
          isActive: true,
          photoUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${s.studentId}`,
          referenceFaceFeatures: [0.85, 0.92, 0.78, 0.88],
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      studentDocs.push(student);
    }

    // 5. Generate Past 14 Days Attendance History
    const primaryTeacher = await User.findOne({ email: 'teacher@school.edu' });
    const teacherId = primaryTeacher?._id || adminUser._id;

    for (let dayOffset = 13; dayOffset >= 0; dayOffset--) {
      const dateObj = new Date();
      dateObj.setDate(dateObj.getDate() - dayOffset);
      const dayOfWeek = dateObj.getDay();
      if (dayOfWeek === 0) continue; // Skip Sunday

      const dateStr = dateObj.toISOString().split('T')[0];

      for (const cc of classConfigs) {
        const classStudents = studentDocs.filter(
          (s) => s.class === cc.name && s.section === cc.section
        );
        if (classStudents.length === 0) continue;

        const sessionId = `seed_${cc.name.replace(/\s+/g, '')}_${cc.section}_${dateStr}`;

        let present = 0;
        let absent = 0;
        let late = 0;

        const recordsList: {
          sessionId: string;
          studentId: any;
          date: string;
          class: string;
          section: string;
          status: 'present' | 'absent' | 'late';
          aiMatched: boolean;
          confidence: number;
          manualOverride: boolean;
          verifiedByTeacher: boolean;
          school: string;
        }[] = [];

        classStudents.forEach((student, index) => {
          // Deterministic pattern for varied attendance percentage
          const rand = (student.studentId.charCodeAt(student.studentId.length - 1) + dayOffset) % 10;
          let status: 'present' | 'absent' | 'late' = 'present';

          // Ensure STU-05A-05 has low attendance for testing alerts
          if (student.studentId === 'STU-05A-05' && dayOffset % 2 === 0) {
            status = 'absent';
          } else if (rand === 0) {
            status = 'absent';
          } else if (rand === 1) {
            status = 'late';
          }

          if (status === 'present') present++;
          else if (status === 'absent') absent++;
          else if (status === 'late') late++;

          recordsList.push({
            sessionId,
            studentId: student._id,
            date: dateStr,
            class: cc.name,
            section: cc.section,
            status,
            aiMatched: true,
            confidence: 0.85 + (index % 10) * 0.01,
            manualOverride: false,
            verifiedByTeacher: true,
            school: SCHOOL,
          });
        });

        // Upsert Session
        await AttendanceSession.findOneAndUpdate(
          { sessionId },
          {
            sessionId,
            date: dateStr,
            class: cc.name,
            section: cc.section,
            sessionType: 'morning',
            markedBy: teacherId,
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
          },
          { upsert: true, new: true }
        );

        // Upsert Records
        for (const rec of recordsList) {
          await AttendanceRecord.findOneAndUpdate(
            { date: dateStr, studentId: rec.studentId, sessionId } as any,
            { $set: rec },
            { upsert: true, new: true }
          );
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: 'MongoDB Atlas seeded with school data and 14 days of realistic attendance history!',
      school: SCHOOL,
      credentials: {
        admin: { email: 'admin@school.edu', password: 'admin123', name: 'Headmaster Rajesh Verma' },
        teacher: { email: 'teacher@school.edu', password: 'teacher123', name: 'Sunita Devi' },
      },
      counts: {
        students: SAMPLE_STUDENTS.length,
        classes: classConfigs.length,
        teachers: teacherConfigs.length,
      },
    });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json({ success: false, message: 'Seeding failed: ' + (error as Error).message }, { status: 500 });
  }
}
