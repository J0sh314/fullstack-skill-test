import React, { useState } from 'react';
import {
  Modal,
  Form,
  DatePicker,
  Input,
  Upload,
  Button,
  message,
  Typography,
} from 'antd';
import { UploadOutlined, MedicineBoxOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';
import dayjs from 'dayjs';
import { wfhRequestService } from '../services/wfhRequestService';
import { getErrorMessage } from '../utils/format';

const { TextArea } = Input;
const { Text } = Typography;

interface WfhRequestModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const WfhRequestModal: React.FC<WfhRequestModalProps> = ({
  open,
  onClose,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const formData = new FormData();
      formData.append(
        'request_date',
        values.request_date.format('YYYY-MM-DD')
      );
      formData.append('reason', values.reason.trim());

      const file = fileList[0]?.originFileObj;
      if (file) {
        formData.append('letter', file);
      }

      setSubmitting(true);
      await wfhRequestService.create(formData);
      message.success('Pengajuan WFH berhasil dikirim untuk direview Admin!');
      form.resetFields();
      setFileList([]);
      onClose();
      onSuccess?.();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(getErrorMessage(err, 'Gagal mengirim pengajuan WFH'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={
        <span>
          <MedicineBoxOutlined style={{ color: '#2563eb', marginRight: 8 }} />
          Request WFH (Izin Kerja WFH Karena Sakit)
        </span>
      }
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      okText="Kirim Pengajuan WFH"
      cancelText="Batal"
      confirmLoading={submitting}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          request_date: dayjs().add(1, 'day'),
        }}
      >
        <Form.Item
          name="request_date"
          label="Tanggal WFH yang Diajukan (Default: Besok)"
          rules={[{ required: true, message: 'Pilih tanggal pengajuan WFH' }]}
        >
          <DatePicker
            style={{ width: '100%' }}
            format="dddd, DD MMMM YYYY"
          />
        </Form.Item>

        <Form.Item
          name="reason"
          label="Keterangan Sakit / Alasan Pengajuan WFH"
          rules={[
            {
              required: true,
              message: 'Mohon isi keterangan penyakit / alasan pengajuan WFH',
            },
          ]}
        >
          <TextArea
            rows={4}
            placeholder="Contoh: Jadwal besok seharusnya WFO, namun sedang demam/flu sehingga mengajukan izin kerja WFH dari rumah..."
          />
        </Form.Item>

        <Form.Item label="Lampiran Surat Sakit / Bukti Pendukung (Foto atau PDF)">
          <Upload
            fileList={fileList}
            beforeUpload={() => false}
            onChange={({ fileList: newList }) => setFileList(newList.slice(-1))}
            accept="image/*,.pdf"
            maxCount={1}
          >
            <Button icon={<UploadOutlined />}>
              Upload Surat WFH / Surat Dokter
            </Button>
          </Upload>
          <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 6 }}>
            Format yang didukung: JPG, PNG, WEBP, atau PDF (Maks 5MB)
          </Text>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default WfhRequestModal;
