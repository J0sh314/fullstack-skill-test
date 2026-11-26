import React, { useEffect, useState, useCallback } from 'react';
import {
  Table,
  Typography,
  Image,
  Button,
  Modal,
  Input,
  Upload,
  Space,
  message,
  Tag,
} from 'antd';
import {
  EditOutlined,
  UploadOutlined,
  EnvironmentOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import type { UploadFile } from 'antd/es/upload/interface';
import { attendanceService } from '../../services/attendanceService';
import { Attendance } from '../../types';
import { formatDate, getErrorMessage, photoSrc } from '../../utils/format';

const { Title, Text } = Typography;
const { TextArea } = Input;

const AttendanceHistory: React.FC = () => {
  const [data, setData] = useState<Attendance[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);

  const [editingRecord, setEditingRecord] = useState<Attendance | null>(null);
  const [editNotes, setEditNotes] = useState('');
  const [editFileList, setEditFileList] = useState<UploadFile[]>([]);
  const [editCoords, setEditCoords] = useState<{ latitude: number; longitude: number } | null>(
    null
  );
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await attendanceService.getMy(page, pageSize);
      setData(result.data);
      setTotal(result.meta?.total ?? result.total);
    } catch (error) {
      console.error('Failed to fetch attendance history:', error);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openEditModal = (record: Attendance) => {
    setEditingRecord(record);
    setEditNotes(record.notes || '');
    setEditFileList([]);
    if (record.latitude != null && record.longitude != null) {
      setEditCoords({
        latitude: Number(record.latitude),
        longitude: Number(record.longitude),
      });
    } else {
      setEditCoords(null);
    }
  };

  const refreshEditLocation = () => {
    if (!navigator.geolocation) {
      message.warning('Geolocation is not supported in your browser');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setEditCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setLocating(false);
        message.success('Location updated to current GPS position');
      },
      (err) => {
        setLocating(false);
        message.error(err.message || 'Unable to get GPS location');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSaveEdit = async () => {
    if (!editingRecord) return;
    const formData = new FormData();
    const newFile = editFileList[0]?.originFileObj;
    if (newFile) {
      formData.append('photo', newFile);
    }
    formData.append('notes', editNotes.trim());
    if (editCoords) {
      formData.append('latitude', editCoords.latitude.toString());
      formData.append('longitude', editCoords.longitude.toString());
    }

    setSaving(true);
    try {
      await attendanceService.update(editingRecord.id, formData);
      message.success('Attendance updated successfully');
      setEditingRecord(null);
      fetchData();
    } catch (err) {
      message.error(getErrorMessage(err, 'Failed to update attendance'));
    } finally {
      setSaving(false);
    }
  };

  const columns: ColumnsType<Attendance> = [
    {
      title: 'Date',
      dataIndex: 'attendance_date',
      key: 'attendance_date',
      render: (date: string) => formatDate(date),
      width: 140,
    },
    {
      title: 'Clock-in Time',
      dataIndex: 'clock_in_time',
      key: 'clock_in_time',
      width: 120,
    },
    {
      title: 'Photo',
      dataIndex: 'photo_url',
      key: 'photo_url',
      width: 90,
      render: (photoUrl: string) => (
        <Image
          src={photoSrc(photoUrl)}
          alt="Attendance"
          width={50}
          height={50}
          style={{ objectFit: 'cover', borderRadius: 4 }}
        />
      ),
    },
    {
      title: 'Location',
      key: 'location',
      width: 180,
      render: (_, record) =>
        record.latitude != null && record.longitude != null ? (
          <a
            href={`https://www.google.com/maps?q=${record.latitude},${record.longitude}`}
            target="_blank"
            rel="noreferrer"
          >
            <EnvironmentOutlined /> {Number(record.latitude).toFixed(4)},{' '}
            {Number(record.longitude).toFixed(4)}
          </a>
        ) : (
          '-'
        ),
    },
    {
      title: 'Notes',
      dataIndex: 'notes',
      key: 'notes',
      ellipsis: true,
      render: (notes: string | null) => notes || '-',
    },
    {
      title: 'Action',
      key: 'action',
      width: 100,
      render: (_, record) => (
        <Button
          type="link"
          icon={<EditOutlined />}
          onClick={() => openEditModal(record)}
        >
          Edit
        </Button>
      ),
    },
  ];

  return (
    <div>
      <Title level={4}>Attendance History</Title>
      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `Total ${t} records`,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
      />

      <Modal
        title={
          editingRecord
            ? `Edit Attendance (${formatDate(editingRecord.attendance_date)})`
            : 'Edit Attendance'
        }
        open={!!editingRecord}
        onCancel={() => setEditingRecord(null)}
        onOk={handleSaveEdit}
        okText="Save Changes"
        confirmLoading={saving}
      >
        {editingRecord && (
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                Replace Photo (Optional)
              </Text>
              <Space align="center" size="middle">
                <Image
                  src={photoSrc(editingRecord.photo_url)}
                  alt="Current"
                  width={70}
                  height={70}
                  style={{ objectFit: 'cover', borderRadius: 6 }}
                />
                <Upload
                  listType="picture-card"
                  fileList={editFileList}
                  beforeUpload={() => false}
                  onChange={({ fileList }) => setEditFileList(fileList.slice(-1))}
                  accept="image/*"
                  maxCount={1}
                >
                  {editFileList.length === 0 && (
                    <div>
                      <UploadOutlined />
                      <div style={{ marginTop: 4, fontSize: 12 }}>New Photo</div>
                    </div>
                  )}
                </Upload>
              </Space>
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                }}
              >
                <Text strong>Location</Text>
                <Button
                  size="small"
                  icon={<ReloadOutlined />}
                  loading={locating}
                  onClick={refreshEditLocation}
                >
                  Update to Current GPS
                </Button>
              </div>
              {editCoords ? (
                <Tag color="green" icon={<EnvironmentOutlined />}>
                  {editCoords.latitude.toFixed(6)}, {editCoords.longitude.toFixed(6)}
                </Tag>
              ) : (
                <Text type="secondary">No coordinates recorded</Text>
              )}
            </div>

            <div>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                Notes
              </Text>
              <TextArea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Update attendance notes..."
              />
            </div>
          </Space>
        )}
      </Modal>
    </div>
  );
};

export default AttendanceHistory;
