import React, { useEffect, useState } from 'react';
import {
  Card,
  Descriptions,
  Image,
  Typography,
  Button,
  Spin,
  Result,
  Row,
  Col,
  Space,
  Popconfirm,
  message,
} from 'antd';
import { ArrowLeftOutlined, DeleteOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { attendanceService } from '../../services/attendanceService';
import { Attendance } from '../../types';
import { formatDate, getErrorMessage, photoSrc } from '../../utils/format';

const { Title } = Typography;

const AttendanceDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [attendance, setAttendance] = useState<Attendance | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setAttendance(await attendanceService.getById(Number(id)));
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const handleDelete = async () => {
    if (!attendance) return;
    setDeleting(true);
    try {
      await attendanceService.delete(attendance.id);
      message.success('Attendance record deleted');
      navigate('/admin/attendances');
    } catch (err) {
      message.error(getErrorMessage(err, 'Failed to delete attendance record'));
      setDeleting(false);
    }
  };

  const back = (
    <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/admin/attendances')}>
      Back to Monitor
    </Button>
  );

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (notFound || !attendance) {
    return <Result status="404" title="Attendance not found" extra={back} />;
  }

  const hasLocation = attendance.latitude != null && attendance.longitude != null;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>
          Attendance Detail
        </Title>
        <Space>
          <Popconfirm
            title="Delete this attendance record?"
            description="This action cannot be undone."
            onConfirm={handleDelete}
            okText="Delete"
            okButtonProps={{ danger: true }}
          >
            <Button danger icon={<DeleteOutlined />} loading={deleting}>
              Delete Attendance
            </Button>
          </Popconfirm>
          {back}
        </Space>
      </div>

      <Row gutter={[24, 24]}>
        <Col xs={24} md={10}>
          <Card title="Photo Proof">
            <Image
              src={photoSrc(attendance.photo_url)}
              alt="Attendance proof"
              style={{ width: '100%', borderRadius: 8 }}
            />
          </Card>
        </Col>
        <Col xs={24} md={14}>
          <Card title="Information">
            <Descriptions column={1} bordered size="middle">
              <Descriptions.Item label="Employee">{attendance.employee?.name}</Descriptions.Item>
              <Descriptions.Item label="Email">{attendance.employee?.email}</Descriptions.Item>
              <Descriptions.Item label="Department">
                {attendance.employee?.department || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="Position">
                {attendance.employee?.position || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="Date">
                {formatDate(attendance.attendance_date, 'dddd, DD MMMM YYYY')}
              </Descriptions.Item>
              <Descriptions.Item label="Clock-in Time">{attendance.clock_in_time}</Descriptions.Item>
              <Descriptions.Item label="Notes">{attendance.notes || '-'}</Descriptions.Item>
              <Descriptions.Item label="Location">
                {hasLocation ? (
                  <div>
                    <div style={{ marginBottom: 8 }}>
                      <a
                        href={`https://www.google.com/maps?q=${attendance.latitude},${attendance.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {attendance.latitude}, {attendance.longitude} (Open in Google Maps)
                      </a>
                    </div>
                    <div
                      style={{
                        border: '1px solid #d9d9d9',
                        borderRadius: 8,
                        overflow: 'hidden',
                      }}
                    >
                      <iframe
                        title="Attendance Location Map"
                        width="100%"
                        height="220"
                        style={{ border: 0, display: 'block' }}
                        src={`https://www.openstreetmap.org/export/embed.html?bbox=${(Number(attendance.longitude) - 0.004).toFixed(6)}%2C${(Number(attendance.latitude) - 0.003).toFixed(6)}%2C${(Number(attendance.longitude) + 0.004).toFixed(6)}%2C${(Number(attendance.latitude) + 0.003).toFixed(6)}&layer=mapnik&marker=${attendance.latitude}%2C${attendance.longitude}`}
                      />
                    </div>
                  </div>
                ) : (
                  '-'
                )}
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default AttendanceDetail;
