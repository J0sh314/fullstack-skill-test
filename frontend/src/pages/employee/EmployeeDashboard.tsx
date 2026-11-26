import React, { useEffect, useState, useCallback } from 'react';
import {
  Card,
  Row,
  Col,
  Typography,
  Button,
  Tag,
  Statistic,
  Spin,
  Table,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  FormOutlined,
  CalendarOutlined,
  MedicineBoxOutlined,
  SunOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { attendanceService } from '../../services/attendanceService';
import { wfhRequestService } from '../../services/wfhRequestService';
import { Attendance, WfhRequestItem, WfhRequestStatus } from '../../types';
import { formatDate, photoSrc, todayStr } from '../../utils/format';
import WfhRequestModal from '../../components/WfhRequestModal';

const { Title, Text } = Typography;

const statusTagColor: Record<WfhRequestStatus, string> = {
  PENDING: 'orange',
  APPROVED: 'green',
  REJECTED: 'red',
};

const EmployeeDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(dayjs());
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const [totalRecords, setTotalRecords] = useState(0);
  const [wfhRequests, setWfhRequests] = useState<WfhRequestItem[]>([]);
  const [wfhModalOpen, setWfhModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(dayjs()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const [result, myWfh] = await Promise.all([
        attendanceService.getMy(1, 100),
        wfhRequestService.getMy().catch(() => []),
      ]);
      setTotalRecords(result.meta?.total ?? result.total);
      const today = todayStr();
      const todayRecord = result.data.find(
        (a) => formatDate(a.attendance_date, 'YYYY-MM-DD') === today
      );
      setTodayAttendance(todayRecord || null);
      setWfhRequests(myWfh);
    } catch (error) {
      console.error('Failed to fetch attendance data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
      </div>
    );
  }

  const wfhColumns: ColumnsType<WfhRequestItem> = [
    {
      title: 'Tanggal WFH',
      dataIndex: 'request_date',
      key: 'request_date',
      render: (d: string) => formatDate(d, 'dddd, DD MMM YYYY'),
    },
    {
      title: 'Alasan / Keluhan Sakit',
      dataIndex: 'reason',
      key: 'reason',
      ellipsis: true,
    },
    {
      title: 'Surat WFH / Sakit',
      dataIndex: 'letter_url',
      key: 'letter_url',
      render: (url: string | null) =>
        url ? (
          <a href={photoSrc(url)} target="_blank" rel="noreferrer">
            <FileTextOutlined /> Lihat Surat
          </a>
        ) : (
          '-'
        ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: WfhRequestStatus) => (
        <Tag color={statusTagColor[status]}>{status}</Tag>
      ),
    },
    {
      title: 'Catatan Review Admin',
      dataIndex: 'admin_notes',
      key: 'admin_notes',
      render: (notes: string | null) => notes || '-',
    },
  ];

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 24,
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0 }}>
            Dashboard / <span style={{ color: '#2563eb' }}>Attendance Insights</span>
          </Title>
          <Text type="secondary">Welcome back, {user?.name}</Text>
        </div>
        <Button
          icon={<FormOutlined />}
          onClick={() => navigate('/employee/attendance/submit')}
        >
          Submit Attendance
        </Button>
      </div>

      <Row gutter={[16, 16]}>
        {/* Left Realtime Clock Card matching template */}
        <Col xs={24} lg={7}>
          <Card style={{ height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
              <SunOutlined style={{ fontSize: 38, color: '#9ca3af' }} />
              <div>
                <Title level={3} style={{ margin: 0, color: '#e5e7eb', fontWeight: 500 }}>
                  {currentTime.format('h:mm:ss A')}
                </Title>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Realtime Insight
                </Text>
              </div>
            </div>
            <div style={{ marginBottom: 24 }}>
              <Text style={{ display: 'block', color: '#e5e7eb', fontWeight: 600 }}>
                Today:
              </Text>
              <Title level={4} style={{ margin: 0 }}>
                {currentTime.format('DD MMMM YYYY')}
              </Title>
            </div>
            <Button
              type="primary"
              block
              size="large"
              icon={<MedicineBoxOutlined />}
              onClick={() => setWfhModalOpen(true)}
            >
              Request WFH (Sakit)
            </Button>
          </Card>
        </Col>

        {/* Right Metric Cards */}
        <Col xs={24} lg={17}>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12}>
              <Card>
                <Statistic
                  title="Today's Status"
                  value={todayAttendance ? 'Submitted' : 'Not Submitted'}
                  valueStyle={{ color: todayAttendance ? '#22c55e' : '#f59e0b', fontWeight: 700 }}
                  prefix={todayAttendance ? <CheckCircleOutlined /> : <ClockCircleOutlined />}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12}>
              <Card>
                <Statistic
                  title="Clock-in Time"
                  value={todayAttendance ? todayAttendance.clock_in_time : '--:--'}
                  valueStyle={{ color: '#f3f4f6', fontWeight: 700 }}
                  prefix={<ClockCircleOutlined style={{ color: '#2563eb' }} />}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12}>
              <Card>
                <Statistic
                  title="Total Attendance Records"
                  value={totalRecords}
                  valueStyle={{ color: '#f3f4f6', fontWeight: 700 }}
                  prefix={<CalendarOutlined style={{ color: '#2563eb' }} />}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12}>
              <Card>
                <Statistic
                  title="WFH Sick Requests"
                  value={wfhRequests.length}
                  valueStyle={{ color: '#f3f4f6', fontWeight: 700 }}
                  prefix={<MedicineBoxOutlined style={{ color: '#2563eb' }} />}
                />
              </Card>
            </Col>
          </Row>
        </Col>
      </Row>

      <Card
        title="Riwayat Pengajuan Surat WFH"
        style={{ marginTop: 24 }}
      >
        <Table
          columns={wfhColumns}
          dataSource={wfhRequests}
          rowKey="id"
          pagination={{ pageSize: 5 }}
          locale={{ emptyText: 'Belum ada pengajuan surat WFH' }}
        />
      </Card>

      <WfhRequestModal
        open={wfhModalOpen}
        onClose={() => setWfhModalOpen(false)}
        onSuccess={fetchData}
      />
    </div>
  );
};

export default EmployeeDashboard;
