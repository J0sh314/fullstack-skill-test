import React, { useState } from 'react';
import { Form, Input, Select, Button, Space, Switch, message } from 'antd';
import { Employee } from '../../types';
import { employeeService } from '../../services/employeeService';
import { getErrorMessage } from '../../utils/format';

interface EmployeeFormProps {
  employee: Employee | null;
  onSuccess: () => void;
  onCancel: () => void;
}

const EmployeeForm: React.FC<EmployeeFormProps> = ({ employee, onSuccess, onCancel }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const isEdit = !!employee;

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      if (isEdit) {
        // Remove password if empty on edit
        const updateData = { ...values };
        if (!updateData.password) {
          delete updateData.password;
        }
        await employeeService.update(employee!.id, updateData);
        message.success('Employee updated successfully');
      } else {
        await employeeService.create(values);
        message.success('Employee created successfully');
      }
      onSuccess();
    } catch (error: any) {
      message.error(getErrorMessage(error, 'Operation failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={onFinish}
      initialValues={
        isEdit
          ? {
              name: employee!.name,
              email: employee!.email,
              phone: employee!.phone || '',
              department: employee!.department || '',
              position: employee!.position || '',
              role: employee!.role,
              is_active: employee!.is_active,
            }
          : { role: 'EMPLOYEE' }
      }
    >
      <Form.Item
        name="name"
        label="Name"
        rules={[{ required: true, message: 'Please enter the name' }]}
      >
        <Input placeholder="Full name" />
      </Form.Item>

      <Form.Item
        name="email"
        label="Email"
        rules={[
          { required: true, message: 'Please enter the email' },
          { type: 'email', message: 'Please enter a valid email' },
        ]}
      >
        <Input placeholder="Email address" />
      </Form.Item>

      <Form.Item
        name="password"
        label={isEdit ? 'Password (leave blank to keep current)' : 'Password'}
        rules={isEdit ? [] : [{ required: true, message: 'Please enter a password' }]}
      >
        <Input.Password placeholder={isEdit ? 'Leave blank to keep unchanged' : 'Password'} />
      </Form.Item>

      <Form.Item name="phone" label="Phone">
        <Input placeholder="Phone number" />
      </Form.Item>

      <Form.Item name="department" label="Department">
        <Input placeholder="Department" />
      </Form.Item>

      <Form.Item name="position" label="Position">
        <Input placeholder="Position / Job title" />
      </Form.Item>

      <Form.Item name="role" label="Role">
        <Select>
          <Select.Option value="EMPLOYEE">Employee</Select.Option>
          <Select.Option value="ADMIN">Admin</Select.Option>
        </Select>
      </Form.Item>

      {isEdit && (
        <Form.Item name="is_active" label="Active Status" valuePropName="checked">
          <Switch checkedChildren="Active" unCheckedChildren="Inactive" />
        </Form.Item>
      )}

      <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
        <Space>
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="primary" htmlType="submit" loading={loading}>
            {isEdit ? 'Update' : 'Create'}
          </Button>
        </Space>
      </Form.Item>
    </Form>
  );
};

export default EmployeeForm;
