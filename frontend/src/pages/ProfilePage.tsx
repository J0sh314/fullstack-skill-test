import React, { useEffect, useState } from 'react';
import {
  Card,
  Form,
  Input,
  Button,
  Typography,
  Row,
  Col,
  Avatar,
  Tag,
  Divider,
  message,
  Descriptions,
} from 'antd';
import {
  UserOutlined,
  MailOutlined,
  PhoneOutlined,
  LockOutlined,
  SaveOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { getErrorMessage } from '../utils/format';

const { Title, Text } = Typography;

const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      profileForm.setFieldsValue({
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        department: user.department || '',
        position: user.position || '',
      });
    }
  }, [user, profileForm]);

  const handleUpdateProfile = async (values: {
    name: string;
    phone?: string;
    department?: string;
    position?: string;
  }) => {
    setSavingProfile(true);
    try {
      await authService.updateProfile({
        name: values.name,
        phone: values.phone,
        department: values.department,
        position: values.position,
      });
      await refreshUser();
      message.success('Profile updated successfully!');
    } catch (err) {
      message.error(getErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (values: {
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  }) => {
    if (values.newPassword !== values.confirmPassword) {
      message.error('New passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      await authService.updateProfile({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      passwordForm.resetFields();
      message.success('Password updated successfully!');
    } catch (err) {
      message.error(getErrorMessage(err, 'Failed to update password'));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div>
      <Title level={4}>My Profile</Title>

      <Row gutter={[24, 24]}>
        {/* Left Summary Card */}
        <Col xs={24} md={8}>
          <Card style={{ textAlign: 'center' }}>
            <Avatar
              size={88}
              icon={<UserOutlined />}
              style={{
                backgroundColor: user?.role === 'ADMIN' ? '#722ed1' : '#1677ff',
                marginBottom: 16,
              }}
            />
            <Title level={4} style={{ marginBottom: 4 }}>
              {user?.name}
            </Title>
            <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
              {user?.email}
            </Text>
            <Tag
              color={user?.role === 'ADMIN' ? 'purple' : 'blue'}
              icon={<SafetyCertificateOutlined />}
            >
              {user?.role === 'ADMIN' ? 'HRD Admin' : 'Employee'}
            </Tag>

            <Divider />

            <Descriptions column={1} size="small" style={{ textAlign: 'left' }}>
              <Descriptions.Item label="Department">
                {user?.department || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="Position">
                {user?.position || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="Phone">
                {user?.phone || '-'}
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        {/* Right Edit Forms */}
        <Col xs={24} md={16}>
          <Card title="Personal Information" style={{ marginBottom: 24 }}>
            <Form
              form={profileForm}
              layout="vertical"
              onFinish={handleUpdateProfile}
            >
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="name"
                    label="Full Name"
                    rules={[{ required: true, message: 'Please enter your name' }]}
                  >
                    <Input prefix={<UserOutlined />} placeholder="Your full name" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="email" label="Email Address">
                    <Input prefix={<MailOutlined />} disabled />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="phone" label="Phone Number">
                    <Input prefix={<PhoneOutlined />} placeholder="e.g. +62 812 3456 7890" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="department" label="Department">
                    <Input placeholder="e.g. Engineering, HRD" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="position" label="Position">
                    <Input placeholder="e.g. Software Engineer" />
                  </Form.Item>
                </Col>
              </Row>
              <Button
                type="primary"
                htmlType="submit"
                icon={<SaveOutlined />}
                loading={savingProfile}
              >
                Save Profile
              </Button>
            </Form>
          </Card>

          <Card title="Change Password">
            <Form
              form={passwordForm}
              layout="vertical"
              onFinish={handleChangePassword}
            >
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="currentPassword"
                    label="Current Password"
                    rules={[{ required: true, message: 'Please enter current password' }]}
                  >
                    <Input.Password
                      prefix={<LockOutlined />}
                      placeholder="Current password"
                    />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="newPassword"
                    label="New Password"
                    rules={[
                      { required: true, message: 'Please enter a new password' },
                      { min: 6, message: 'Password must be at least 6 characters' },
                    ]}
                  >
                    <Input.Password
                      prefix={<LockOutlined />}
                      placeholder="At least 6 characters"
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="confirmPassword"
                    label="Confirm New Password"
                    rules={[{ required: true, message: 'Please confirm new password' }]}
                  >
                    <Input.Password
                      prefix={<LockOutlined />}
                      placeholder="Re-enter new password"
                    />
                  </Form.Item>
                </Col>
              </Row>
              <Button
                type="primary"
                htmlType="submit"
                icon={<LockOutlined />}
                loading={savingPassword}
              >
                Update Password
              </Button>
            </Form>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default ProfilePage;
