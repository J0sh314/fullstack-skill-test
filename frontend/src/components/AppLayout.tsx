import React, { useState } from 'react';
import { Layout, Menu, Button, Typography } from 'antd';
import type { MenuProps } from 'antd';
import {
  DashboardOutlined,
  TeamOutlined,
  CalendarOutlined,
  FormOutlined,
  HistoryOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
  FileProtectOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const AppLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const profilePath = user?.role === 'ADMIN' ? '/admin/profile' : '/employee/profile';

  const employeeMenuItems: MenuProps['items'] = [
    {
      key: '/employee/dashboard',
      icon: <DashboardOutlined />,
      label: 'Dashboard',
    },
    {
      key: '/employee/attendance/submit',
      icon: <FormOutlined />,
      label: 'Submit Attendance',
      onTitleClick: () => navigate('/employee/attendance/submit'),
      children: [
        {
          key: '/employee/attendance/history',
          icon: <HistoryOutlined />,
          label: 'Attendance History',
        },
      ],
    },
  ];

  const adminMenuItems: MenuProps['items'] = [
    {
      key: '/admin/dashboard',
      icon: <DashboardOutlined />,
      label: 'Dashboard',
    },
    {
      key: '/admin/employees',
      icon: <TeamOutlined />,
      label: 'Employee Management',
    },
    {
      key: '/admin/attendances',
      icon: <CalendarOutlined />,
      label: 'Attendance Monitor',
    },
    {
      key: '/admin/wfh-requests',
      icon: <FileProtectOutlined />,
      label: 'WFH Requests',
    },
  ];

  const menuItems = user?.role === 'ADMIN' ? adminMenuItems : employeeMenuItems;

  return (
    <Layout style={{ minHeight: '100vh', background: '#0b0d11' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        breakpoint="lg"
        onBreakpoint={(broken) => setCollapsed(broken)}
        width={230}
        style={{
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          background: '#12151c',
          borderRight: '1px solid #222634',
        }}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            color: '#fff',
            fontSize: collapsed ? 16 : 18,
            fontWeight: 700,
            borderBottom: '1px solid #222634',
            letterSpacing: 0.4,
          }}
        >
          <span style={{ color: '#2563eb' }}>◆</span>
          {collapsed ? 'WFH' : 'WFH Attendance'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          defaultOpenKeys={['/employee/attendance/submit']}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{
            background: '#12151c',
            borderRight: 0,
            padding: '8px 6px',
          }}
        />
      </Sider>
      <Layout
        style={{
          marginLeft: collapsed ? 80 : 230,
          transition: 'margin-left 0.2s',
          background: '#0b0d11',
        }}
      >
        <Header
          style={{
            padding: '0 24px',
            background: '#161920',
            borderBottom: '1px solid #222634',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            zIndex: 10,
          }}
        >
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ fontSize: 16, color: '#e5e7eb' }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Button
              type="text"
              onClick={() => navigate(profilePath)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '4px 12px',
                borderRadius: 8,
                background:
                  location.pathname === profilePath
                    ? 'rgba(37, 99, 235, 0.18)'
                    : 'transparent',
              }}
              title="Buka Halaman Profile"
            >
              <UserOutlined style={{ color: '#2563eb' }} />
              <Text strong style={{ color: '#f3f4f6' }}>
                {user?.name}
              </Text>
            </Button>
            <Button
              type="text"
              icon={<LogoutOutlined />}
              onClick={handleLogout}
              style={{ color: '#9ca3af' }}
            >
              Logout
            </Button>
          </div>
        </Header>
        <Content
          style={{
            margin: 24,
            padding: 24,
            background: '#0b0d11',
            minHeight: 280,
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default AppLayout;
