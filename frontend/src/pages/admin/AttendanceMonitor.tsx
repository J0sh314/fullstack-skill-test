import React, { useEffect, useState, useCallback } from 'react';
import {
  Table,
  Typography,
  DatePicker,
  Select,
  Image,
  Row,
  Col,
  Button,
  Space,
  Popconfirm,
  message,
} from 'antd';
import { EyeOutlined, DeleteOutlined, ClearOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useNavigate } from 'react-router-dom';
import { attendanceService } from '../../services/attendanceService';
import { employeeService } from '../../services/employeeService';
import { Attendance, Employee } from '../../types';
import { formatDate, getErrorMessage, photoSrc } from '../../utils/format';

const { Title } = Typography;
const { RangePicker } = DatePicker;

const AttendanceMonitor: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<Attendance[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<number | undefined>();
  const [dateRange, setDateRange] = useState<[string, string] | null>(null);

  useEffect(() => {
    employeeService
      .getAll(1, 1000)
      .then((result) => setEmployees(result.data))
      .catch((error) => console.error('Failed to fetch employees:', error));
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const filters: { employee_id?: number; start_date?: string; end_date?: string } = {};
      if (selectedEmployee) filters.employee_id = selectedEmployee;
      if (dateRange) {
        filters.start_date = dateRange[0];
        filters.end_date = dateRange[1];
      }
      const result = await attendanceService.getAll(page, pageSize, filters);
      setData(result.data);
      setTotal(result.meta?.total ?? result.total);
    } catch (error) {
      console.error('Failed to fetch attendances:', error);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, selectedEmployee, dateRange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDeleteRecord = async (id: number) => {
    try {
      await attendanceService.delete(id);
      message.success('Attendance record deleted');
      fetchData();
    } catch (err) {
      message.error(getErrorMessage(err, 'Failed to delete attendance record'));
    }
  };

  const handleDeleteEmployeeLogs = async () => {
    if (!selectedEmployee) return;
    try {
      const res = await attendanceService.deleteByEmployee(selectedEmployee);
      message.success(res.message || 'Employee attendance logs cleared');
      fetchData();
    } catch (err) {
      message.error(getErrorMessage(err, 'Failed to clear employee logs'));
    }
  };

  const columns: ColumnsType<Attendance> = [
    {
      title: 'Employee Name',
      key: 'employeeName',
      render: (_, record) => record.employee?.name || `Employee #${record.employee_id}`,
    },
    {
      title: 'Department',
      key: 'department',
      render: (_, record) => record.employee?.department || '-',
    },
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
      width: 130,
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
      title: 'Notes',
      dataIndex: 'notes',
      key: 'notes',
      ellipsis: true,
      render: (notes: string | null) => notes || '-',
    },
    {
      title: 'Action',
      key: 'action',
      width: 180,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/admin/attendances/${record.id}`)}
          >
            Detail
          </Button>
          <Popconfirm
            title="Delete attendance record?"
            description="This will permanently remove this worker's attendance entry."
            onConfirm={() => handleDeleteRecord(record.id)}
            okText="Delete"
            okButtonProps={{ danger: true }}
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const selectedEmployeeObj = employees.find((e) => e.id === selectedEmployee);

  return (
    <div>
      <Title level={4}>Attendance Monitor</Title>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }} align="middle">
        <Col xs={24} sm={12} md={8}>
          <Select
            placeholder="Filter by employee"
            allowClear
            style={{ width: '100%' }}
            value={selectedEmployee}
            onChange={(value) => {
              setSelectedEmployee(value);
              setPage(1);
            }}
            showSearch
            optionFilterProp="label"
            options={employees
              .filter((e) => e.role === 'EMPLOYEE')
              .map((emp) => ({ value: emp.id, label: emp.name }))}
          />
        </Col>
        <Col xs={24} sm={12} md={8}>
          <RangePicker
            style={{ width: '100%' }}
            onChange={(dates) => {
              if (dates && dates[0] && dates[1]) {
                setDateRange([dates[0].format('YYYY-MM-DD'), dates[1].format('YYYY-MM-DD')]);
              } else {
                setDateRange(null);
              }
              setPage(1);
            }}
          />
        </Col>
        {selectedEmployee && (
          <Col xs={24} sm={24} md={8}>
            <Popconfirm
              title={`Delete all logs for ${selectedEmployeeObj?.name || 'this worker'}?`}
              description="This will permanently delete every attendance log for this employee."
              onConfirm={handleDeleteEmployeeLogs}
              okText="Delete All Logs"
              okButtonProps={{ danger: true }}
            >
              <Button danger icon={<ClearOutlined />}>
                Clear All Logs for {selectedEmployeeObj?.name || 'Worker'}
              </Button>
            </Popconfirm>
          </Col>
        )}
      </Row>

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
    </div>
  );
};

export default AttendanceMonitor;
