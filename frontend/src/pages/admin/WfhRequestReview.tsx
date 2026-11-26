import React, { useEffect, useState, useCallback } from 'react';
import {
  Table,
  Typography,
  Tag,
  Button,
  Space,
  Modal,
  Input,
  Select,
  Image,
  message,
  Card,
} from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { wfhRequestService } from '../../services/wfhRequestService';
import { WfhRequestItem, WfhRequestStatus } from '../../types';
import { formatDate, getErrorMessage, photoSrc } from '../../utils/format';

const { Title, Text } = Typography;
const { TextArea } = Input;

const statusColors: Record<WfhRequestStatus, string> = {
  PENDING: 'orange',
  APPROVED: 'green',
  REJECTED: 'red',
};

const WfhRequestReview: React.FC = () => {
  const [data, setData] = useState<WfhRequestItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<WfhRequestStatus | undefined>();

  const [reviewingItem, setReviewingItem] = useState<WfhRequestItem | null>(null);
  const [reviewAction, setReviewAction] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [adminNotes, setAdminNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const list = await wfhRequestService.getAll(statusFilter);
      setData(list);
    } catch (err) {
      message.error(getErrorMessage(err, 'Gagal memuat daftar pengajuan WFH'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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
      fetchData();
    } catch (err) {
      message.error(getErrorMessage(err, 'Gagal menyimpan hasil review'));
    } finally {
      setSubmitting(false);
    }
  };

  const isImageFile = (url: string) => /\.(jpg|jpeg|png|gif|webp)$/i.test(url);

  const columns: ColumnsType<WfhRequestItem> = [
    {
      title: 'Employee',
      key: 'employee',
      render: (_, record) => (
        <div>
          <Text strong>{record.employee?.name || `Employee #${record.employee_id}`}</Text>
          <div style={{ fontSize: 12, color: '#9ca3af' }}>
            {record.employee?.email}
          </div>
        </div>
      ),
    },
    {
      title: 'Department',
      key: 'department',
      render: (_, record) => record.employee?.department || '-',
    },
    {
      title: 'Tanggal WFH',
      dataIndex: 'request_date',
      key: 'request_date',
      render: (d: string) => formatDate(d, 'dddd, DD MMM YYYY'),
      width: 170,
    },
    {
      title: 'Alasan / Keterangan Sakit',
      dataIndex: 'reason',
      key: 'reason',
    },
    {
      title: 'Surat WFH / Bukti',
      dataIndex: 'letter_url',
      key: 'letter_url',
      width: 150,
      render: (url: string | null) => {
        if (!url) return <Text type="secondary">Tidak ada lampiran</Text>;
        const fullUrl = photoSrc(url);
        if (isImageFile(url)) {
          return (
            <Image
              src={fullUrl}
              alt="Surat WFH"
              width={56}
              height={56}
              style={{ objectFit: 'cover', borderRadius: 6 }}
            />
          );
        }
        return (
          <a href={fullUrl} target="_blank" rel="noreferrer">
            <FileTextOutlined /> Buka Surat (PDF)
          </a>
        );
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: WfhRequestStatus) => (
        <Tag color={statusColors[status]}>{status}</Tag>
      ),
    },
    {
      title: 'Catatan Admin',
      dataIndex: 'admin_notes',
      key: 'admin_notes',
      render: (notes: string | null) => notes || '-',
    },
    {
      title: 'Action Review',
      key: 'action',
      width: 210,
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

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0 }}>
            Review Pengajuan Surat WFH
          </Title>
          <Text type="secondary">
            Tinjau permohonan kerja WFH dan lampiran surat dari worker
          </Text>
        </div>
        <Select
          placeholder="Filter Status"
          allowClear
          style={{ width: 180 }}
          value={statusFilter}
          onChange={(val) => setStatusFilter(val)}
          options={[
            { value: 'PENDING', label: 'Pending' },
            { value: 'APPROVED', label: 'Approved' },
            { value: 'REJECTED', label: 'Rejected' },
          ]}
        />
      </div>

      <Card>
        <Table
          columns={columns}
          dataSource={data}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10, showTotal: (t) => `Total ${t} pengajuan` }}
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

export default WfhRequestReview;
