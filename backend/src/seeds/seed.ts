import { DataSource } from 'typeorm';
import * as mysql from 'mysql2/promise';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';
import { Employee, EmployeeRole } from '../entities/employee.entity';
import { Attendance } from '../entities/attendance.entity';
import { WfhRequest } from '../entities/wfh-request.entity';

dotenv.config();

const dbHost = process.env.DB_HOST || 'localhost';
const dbPort = parseInt(process.env.DB_PORT || '3306', 10);
const dbUser = process.env.DB_USERNAME || 'root';
const dbPassword = process.env.DB_PASSWORD || 'password';
const dbName = process.env.DB_DATABASE || 'wfh_attendance';

const AppDataSource = new DataSource({
  type: 'mysql',
  host: dbHost,
  port: dbPort,
  username: dbUser,
  password: dbPassword,
  database: dbName,
  entities: [Employee, Attendance, WfhRequest],
  synchronize: true,
});

async function seed() {
  try {
    // Automatically create the database if it does not exist yet
    const connection = await mysql.createConnection({
      host: dbHost,
      port: dbPort,
      user: dbUser,
      password: dbPassword,
    });
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
    await connection.end();

    await AppDataSource.initialize();
    console.log('Database connected');

    const employeeRepository = AppDataSource.getRepository(Employee);

    // Check if data already exists
    const existingCount = await employeeRepository.count();
    if (existingCount > 0) {
      console.log('Seed data already exists. Skipping...');
      await AppDataSource.destroy();
      return;
    }

    const adminPassword = await bcrypt.hash('admin123', 10);
    const employeePassword = await bcrypt.hash('employee123', 10);

    const employees = [
      {
        name: 'Admin User',
        email: 'admin@company.com',
        password: adminPassword,
        phone: '081234567890',
        department: 'Management',
        position: 'System Administrator',
        role: EmployeeRole.ADMIN,
        is_active: true,
      },
      {
        name: 'John Doe',
        email: 'john@company.com',
        password: employeePassword,
        phone: '081234567891',
        department: 'Engineering',
        position: 'Software Engineer',
        role: EmployeeRole.EMPLOYEE,
        is_active: true,
      },
      {
        name: 'Jane Smith',
        email: 'jane@company.com',
        password: employeePassword,
        phone: '081234567892',
        department: 'Design',
        position: 'UI/UX Designer',
        role: EmployeeRole.EMPLOYEE,
        is_active: true,
      },
      {
        name: 'Bob Johnson',
        email: 'bob@company.com',
        password: employeePassword,
        phone: '081234567893',
        department: 'Marketing',
        position: 'Marketing Specialist',
        role: EmployeeRole.EMPLOYEE,
        is_active: true,
      },
    ];

    for (const empData of employees) {
      const employee = employeeRepository.create(empData);
      await employeeRepository.save(employee);
      console.log(`Created employee: ${empData.email}`);
    }

    console.log('Seed completed successfully!');
    await AppDataSource.destroy();
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
}

seed();
