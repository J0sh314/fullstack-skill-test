import React, { useEffect, useState, useCallback } from 'react';
import {
  Table,
  Typography,
  Button,
  Input,
  Tag,
  Space,
  Modal,
  message,
  Popconfirm,
  Switch,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  ClearOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { employeeService } from '../../services/employeeService';
import { attendanceService } from '../../services/attendanceService';
import { Employee } from '../../types';
import { getErrorMessage } from '../../utils/format';
import EmployeeForm from './EmployeeForm';

const { Title } = Typography;

const EmployeeList: React.FC = () => {
  const [data, setData] = useState<Employee[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await employeeService.getAll(page, pageSize, search || undefined);
      setData(result.data);
      setTotal(result.meta?.total ?? result.total);
    } catch (error) {
      console.error('Failed to fetch employees:', error);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleAdd = () => {
    setEditingEmployee(null);
    setModalOpen(true);
  };

  const handleEdit = (employee: Employee) => {
    setEditingEmployee(employee);
    setModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await employeeService.delete(id);
      message.success('Employee deactivated successfully');
      fetchData();
    } catch (error) {
      message.error(getErrorMessage(error, 'Failed to delete employee'));
    }
  };

  const handleClearLogs = async (employee: Employee) => {
    try {
      const res = await attendanceService.deleteByEmployee(employee.id);
      message.success(res.message || `Cleared attendance logs for ${employee.name}`);
    } catch (error) {
      message.error(getErrorMessage(error, 'Failed to clear attendance logs'));
    }
  };

  const handleToggleStatus = async (employee: Employee) => {
    const nextStatus = !employee.is_active;
    setTogglingId(employee.id);
    try {
      await employeeService.update(employee.id, { is_active: nextStatus });
      message.success(
        `Status ${employee.name} berhasil diubah menjadi ${
          nextStatus ? 'Active' : 'Inactive (Non-aktif)'
        }`
      );
      fetchData();
    } catch (error) {
      message.error(getErrorMessage(error, 'Gagal mengubah status employee'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleFormSuccess = () => {
    setModalOpen(false);
    setEditingEmployee(null);
    fetchData();
  };

  const columns: ColumnsType<Employee> = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => a.name.localeCompare(b.name),
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Department',
      dataIndex: 'department',
      key: 'department',
      render: (dept: string | null) => dept || '-',
    },
    {
      title: 'Position',
      dataIndex: 'position',
      key: 'position',
      render: (pos: string | null) => pos || '-',
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => (
        <Tag color={role === 'ADMIN' ? 'blue' : 'default'}>{role}</Tag>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 210,
      render: (isActive: boolean, record) => (
        <Space size="small">
          <Tag color={isActive ? 'green' : 'red'}>
            {isActive ? 'Active' : 'Inactive'}
          </Tag>
          <Popconfirm
            title={
              isActive
                ? `Non-aktifkan ${record.name}?`
                : `Aktifkan kembali ${record.name}?`
            }
            description={
              isActive
                ? 'Employee yang non-aktif tidak akan bisa login.'
                : 'Employee akan dapat login kembali.'
            }
            onConfirm={() => handleToggleStatus(record)}
            okText={isActive ? 'Non-aktifkan' : 'Aktifkan'}
            okButtonProps={{ danger: isActive }}
            cancelText="Batal"
          >
            <Switch
              size="small"
              checked={isActive}
              loading={togglingId === record.id}
              checkedChildren="On"
              unCheckedChildren="Off"
            />
          </Popconfirm>
        </Space>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 260,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            Edit
          </Button>
          <Popconfirm
            title={`Clear all attendance logs for ${record.name}?`}
            description="This will permanently delete all attendance history for this worker."
            onConfirm={() => handleClearLogs(record)}
            okText="Clear Logs"
            okButtonProps={{ danger: true }}
            cancelText="Cancel"
          >
            <Button type="link" size="small" danger icon={<ClearOutlined />}>
              Clear Logs
            </Button>
          </Popconfirm>
          <Popconfirm
            title="Deactivate this employee?"
            description="This will soft-delete (deactivate) the employee."
            onConfirm={() => handleDelete(record.id)}
            okText="Yes"
            cancelText="No"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>Employee Management</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          Add Employee
        </Button>
      </div>

      <Input.Search
        placeholder="Search by name or email..."
        allowClear
        onSearch={handleSearch}
        style={{ maxWidth: 400, marginBottom: 16 }}
        prefix={<SearchOutlined />}
      />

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
          showTotal: (t) => `Total ${t} employees`,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
      />

      <Modal
        title={editingEmployee ? 'Edit Employee' : 'Add Employee'}
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingEmployee(null);
        }}
        footer={null}
        destroyOnClose
        width={520}
      >
        <EmployeeForm
          employee={editingEmployee}
          onSuccess={handleFormSuccess}
          onCancel={() => {
            setModalOpen(false);
            setEditingEmployee(null);
          }}
        />
      </Modal>
    </div>
  );
};

export default EmployeeList;
