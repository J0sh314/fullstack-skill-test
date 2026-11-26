import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Employee } from './employee.entity';

// MySQL returns DECIMAL as string; convert to number for API consumers
const decimalTransformer = {
  to: (value?: number | null) => value,
  from: (value?: string | null) =>
    value === null || value === undefined ? null : parseFloat(value),
};

@Entity('attendances')
export class Attendance {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'employee_id' })
  employee_id: number;

  @Column({ name: 'attendance_date', type: 'date' })
  attendance_date: string;

  @Column({ name: 'clock_in_time', type: 'time' })
  clock_in_time: string;

  @Column({ name: 'photo_url', type: 'varchar', length: 255 })
  photo_url: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 8,
    nullable: true,
    transformer: decimalTransformer,
  })
  latitude: number;

  @Column({
    type: 'decimal',
    precision: 11,
    scale: 8,
    nullable: true,
    transformer: decimalTransformer,
  })
  longitude: number;

  @CreateDateColumn({ name: 'created_at' })
  created_at: Date;

  @ManyToOne(() => Employee, (employee) => employee.attendances)
  @JoinColumn({ name: 'employee_id' })
  employee: Employee;
}
