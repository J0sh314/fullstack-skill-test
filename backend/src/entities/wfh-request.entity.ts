import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Employee } from './employee.entity';

export enum WfhRequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

@Entity('wfh_requests')
export class WfhRequest {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'employee_id' })
  employee_id: number;

  @Column({ name: 'request_date', type: 'date' })
  request_date: string;

  @Column({ type: 'text' })
  reason: string;

  @Column({ name: 'letter_url', type: 'varchar', length: 255, nullable: true })
  letter_url: string | null;

  @Column({
    type: 'enum',
    enum: WfhRequestStatus,
    default: WfhRequestStatus.PENDING,
  })
  status: WfhRequestStatus;

  @Column({ name: 'admin_notes', type: 'text', nullable: true })
  admin_notes: string | null;

  @CreateDateColumn({ name: 'created_at' })
  created_at: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updated_at: Date;

  @ManyToOne(() => Employee)
  @JoinColumn({ name: 'employee_id' })
  employee: Employee;
}
