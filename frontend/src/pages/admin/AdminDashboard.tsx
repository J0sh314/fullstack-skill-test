import React, { useEffect, useState, useCallback } from 'react';
import {
  Card,
  Row,
  Col,
  Typography,
  Statistic,
  Spin,
  Button,
  Table,
  Tag,
  Space,
  Modal,
  Input,
  Select,
  Image,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  TeamOutlined,
  UserOutlined,
  CalendarOutlined,
  SunOutlined,
  FileProtectOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { employeeService } from '../../services/employeeService';
import { attendanceService } from '../../services/attendanceService';
import { wfhRequestService } from '../../services/wfhRequestService';
import { WfhRequestItem, WfhRequestStatus } from '../../types';
import { formatDate, getErrorMessage, photoSrc, todayStr } from '../../utils/format';

const { Title, Text } = Typography;
const { TextArea } = Input;

const statusColors: Record<WfhRequestStatus, string> = {
  PENDING: 'orange',
  APPROVED: 'green',
  REJECTED: 'red',
};

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(dayjs());
  const [totalEmployees, setTotalEmployees] = useState(0);
  const [activeEmployees, setActiveEmployees] = useState(0);
  const [todayAttendances, setTodayAttendances] = useState(0);
  const [wfhRequests, setWfhRequests] = useState<WfhRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<WfhRequestStatus | undefined>();
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);

  const [reviewingItem, setReviewingItem] = useState<WfhRequestItem | null>(null);
  const [reviewAction, setReviewAction] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [adminNotes, setAdminNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(dayjs()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchWfhRequests = useCallback(async (filter?: WfhRequestStatus) => {
    setTableLoading(true);
    try {
      const list = await wfhRequestService.getAll(filter);
      setWfhRequests(list);
    } catch (err) {
      console.error('Failed to fetch WFH requests:', err);
    } finally {
      setTableLoading(false);
    }
  }, []);

  const fetchDashboardData = useCallback(async () => {
    try {
      const allEmp = await employeeService.getAll(1, 1000);
      setTotalEmployees(allEmp.meta?.total ?? allEmp.total);
      setActiveEmployees(allEmp.data.filter((e) => e.is_active).length);

      const today = todayStr();
      const [attResult, wfhList] = await Promise.all([
        attendanceService.getAll(1, 1, {
          start_date: today,
          end_date: today,
        }),
        wfhRequestService.getAll(statusFilter).catch(() => []),
      ]);
      setTodayAttendances(attResult.meta?.total ?? attResult.total);
      setWfhRequests(wfhList);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const openReviewModal = (item: WfhRequestItem, action: 'APPROVED' | 'REJECTED') => {
    setReviewingItem(item);
    setReviewAction(action);
    setAdminNotes(item.admin_notes || '');
  };

  const handleConfirmReview = async () => {
    if (!reviewingItem) return;
    setSubmitting(true);
    try {
      await wfhRequestService.review(reviewingItem.id, {
        status: reviewAction,
        admin_notes: adminNotes.trim() || undefined,
      });
      message.success(
        `Pengajuan WFH ${reviewingItem.employee?.name || ''} telah di-${
          reviewAction === 'APPROVED' ? 'setujui (Approved)' : 'tolak (Rejected)'
        }`
      );
      setReviewingItem(null);
      fetchWfhRequests(statusFilter);
    } catch (err) {
      message.error(getErrorMessage(err, 'Gagal menyimpan hasil review'));
    } finally {
      setSubmitting(false);
    }
  };

  const isImageFile = (url: string) => /\.(jpg|jpeg|png|gif|webp)$/i.test(url);

  const pendingWfhCount = wfhRequests.filter((r) => r.status === 'PENDING').length;

  const wfhColumns: ColumnsType<WfhRequestItem> = [
    {
      title: 'Employee',
      key: 'employee',
      render: (_, record) => (
        <div>
          <Text strong>{record.employee?.name || `Employee #${record.employee_id}`}</Text>
          <div style={{ fontSize: 12, color: '#9ca3af' }}>
            {record.employee?.department || record.employee?.email || '-'}
          </div>
        </div>
      ),
    },
    {
      title: 'Tanggal WFH',
      dataIndex: 'request_date',
      key: 'request_date',
      render: (d: string) => formatDate(d, 'dddd, DD MMM YYYY'),
      width: 170,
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
      width: 140,
      render: (url: string | null) => {
        if (!url) return <Text type="secondary">-</Text>;
        const fullUrl = photoSrc(url);
        if (isImageFile(url)) {
          return (
            <Image
              src={fullUrl}
              alt="Surat WFH"
              width={48}
              height={48}
              style={{ objectFit: 'cover', borderRadius: 6 }}
            />
          );
        }
        return (
          <a href={fullUrl} target="_blank" rel="noreferrer">
            <FileTextOutlined /> Lihat Surat
          </a>
        );
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (status: WfhRequestStatus) => (
        <Tag color={statusColors[status]}>{status}</Tag>
      ),
    },
    {
      title: 'Catatan Review Admin',
      dataIndex: 'admin_notes',
      key: 'admin_notes',
      ellipsis: true,
      render: (notes: string | null) => notes || '-',
    },
    {
      title: 'Action Review',
      key: 'action',
      width: 200,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="primary"
            size="small"
            icon={<CheckCircleOutlined />}
            onClick={() => openReviewModal(record, 'APPROVED')}
            disabled={record.status === 'APPROVED'}
          >
            Approve
          </Button>
          <Button
            danger
            size="small"
            icon={<CloseCircleOutlined />}
            onClick={() => openReviewModal(record, 'REJECTED')}
            disabled={record.status === 'REJECTED'}
          >
            Reject
          </Button>
        </Space>
      ),
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>
          Dashboard / <span style={{ color: '#2563eb' }}>Attendance Insights</span>
        </Title>
        <Text type="secondary">Overview of your organization's attendance & WFH requests.</Text>
      </div>

      <Row gutter={[16, 16]}>
        {/* Left Realtime Insight Clock Card matching EmployeeDashboard */}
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
              icon={<FileProtectOutlined />}
              onClick={() => navigate('/admin/wfh-requests')}
            >
              Review WFH Requests ({pendingWfhCount})
            </Button>
          </Card>
        </Col>

        {/* Right 2x2 Stat Cards matching EmployeeDashboard */}
        <Col xs={24} lg={17}>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12}>
              <Card>
                <Statistic
                  title="Total Employees"
                  value={totalEmployees}
                  prefix={<TeamOutlined style={{ color: '#2563eb' }} />}
                  valueStyle={{ color: '#f3f4f6', fontWeight: 700 }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12}>
              <Card>
                <Statistic
                  title="Active Employees"
                  value={activeEmployees}
                  prefix={<UserOutlined style={{ color: '#22c55e' }} />}
                  valueStyle={{ color: '#f3f4f6', fontWeight: 700 }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12}>
              <Card>
                <Statistic
                  title="Today's Attendances"
                  value={todayAttendances}
                  prefix={<CalendarOutlined style={{ color: '#2563eb' }} />}
                  valueStyle={{ color: '#f3f4f6', fontWeight: 700 }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12}>
              <Card>
                <Statistic
                  title="Pending WFH Requests"
                  value={pendingWfhCount}
                  prefix={<FileProtectOutlined style={{ color: '#f59e0b' }} />}
                  valueStyle={{
                    color: pendingWfhCount > 0 ? '#f59e0b' : '#f3f4f6',
                    fontWeight: 700,
                  }}
                />
              </Card>
            </Col>
          </Row>
        </Col>
      </Row>

      {/* Bottom WFH Review List Card matching EmployeeDashboard */}
      <Card
        title="List Review Request Surat WFH"
        style={{ marginTop: 24 }}
        extra={
          <Select
            placeholder="Filter Status"
            allowClear
            size="small"
            style={{ width: 150 }}
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              fetchWfhRequests(val);
            }}
            options={[
              { value: 'PENDING', label: 'Pending' },
              { value: 'APPROVED', label: 'Approved' },
              { value: 'REJECTED', label: 'Rejected' },
            ]}
          />
        }
      >
        <Table
          columns={wfhColumns}
          dataSource={wfhRequests}
          rowKey="id"
          loading={tableLoading}
          pagination={{ pageSize: 5, showTotal: (t) => `Total ${t} pengajuan` }}
          locale={{ emptyText: 'Belum ada pengajuan surat WFH dari worker' }}
        />
      </Card>

      <Modal
        title={
          reviewAction === 'APPROVED'
            ? 'Setujui (Approve) Pengajuan WFH'
            : 'Tolak (Reject) Pengajuan WFH'
        }
        open={!!reviewingItem}
        onCancel={() => setReviewingItem(null)}
        onOk={handleConfirmReview}
        okText={reviewAction === 'APPROVED' ? 'Approve WFH' : 'Reject WFH'}
        okButtonProps={{
          danger: reviewAction === 'REJECTED',
        }}
        confirmLoading={submitting}
      >
        {reviewingItem && (
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <div>
              <Text type="secondary">Worker:</Text>{' '}
              <Text strong>{reviewingItem.employee?.name}</Text>
            </div>
            <div>
              <Text type="secondary">Tanggal WFH:</Text>{' '}
              <Text strong>
                {formatDate(reviewingItem.request_date, 'dddd, DD MMMM YYYY')}
              </Text>
            </div>
            <div>
              <Text type="secondary">Alasan / Sakit:</Text>
              <div
                style={{
                  marginTop: 4,
                  padding: 10,
                  background: '#12151c',
                  borderRadius: 6,
                  border: '1px solid #242936',
                }}
              >
                {reviewingItem.reason}
              </div>
            </div>
            {reviewingItem.letter_url && (
              <div>
                <Text type="secondary" style={{ display: 'block', marginBottom: 6 }}>
                  Lampiran Surat:
                </Text>
                <a
                  href={photoSrc(reviewingItem.letter_url)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <FileTextOutlined /> Buka Lampiran Surat WFH di Tab Baru
                </a>
              </div>
            )}
            <div>
              <Text strong style={{ display: 'block', marginBottom: 6 }}>
                Catatan Review Admin (Opsional)
              </Text>
              <TextArea
                rows={3}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Tambahkan catatan persetujuan atau alasan penolakan..."
              />
            </div>
          </Space>
        )}
      </Modal>
    </div>
  );
};

export default AdminDashboard;
