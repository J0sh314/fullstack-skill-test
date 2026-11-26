import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  Card,
  Upload,
  Button,
  Input,
  Typography,
  message,
  Result,
  Space,
  Spin,
  Radio,
  Alert,
  Tag,
} from 'antd';
import {
  UploadOutlined,
  CameraOutlined,
  SendOutlined,
  EnvironmentOutlined,
  ReloadOutlined,
  RedoOutlined,
  VideoCameraOutlined,
  StopOutlined,
  EditOutlined,
  MedicineBoxOutlined,
} from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';
import dayjs from 'dayjs';
import { attendanceService } from '../../services/attendanceService';
import { Attendance } from '../../types';
import { formatDate, getErrorMessage, photoSrc, todayStr } from '../../utils/format';
import WfhRequestModal from '../../components/WfhRequestModal';

const { Title, Text } = Typography;
const { TextArea } = Input;

type PhotoMode = 'camera' | 'upload';

interface GeoCoords {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

const SubmitAttendance: React.FC = () => {
  const [currentTime, setCurrentTime] = useState(dayjs());
  const [photoMode, setPhotoMode] = useState<PhotoMode>('camera');
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [coords, setCoords] = useState<GeoCoords | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [wfhModalOpen, setWfhModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(dayjs()), 1000);
    return () => clearInterval(timer);
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Live camera is not supported in this browser. Please use File Upload.');
      return;
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      setCameraError(
        err?.message || 'Unable to access camera. Please allow camera permissions or upload a file.'
      );
      setCameraActive(false);
    }
  }, [stopCamera]);

  // Attach stream to video element when cameraActive turns true
  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraActive]);

  // Cleanup camera stream and object URL on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const fetchLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
        setLocating(false);
      },
      (err) => {
        setLocationError(err.message || 'Unable to retrieve your location.');
        setLocating(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, []);

  useEffect(() => {
    const checkTodayAttendance = async () => {
      try {
        const result = await attendanceService.getMy(1, 100);
        const today = todayStr();
        const todayRecord = result.data.find(
          (a) => formatDate(a.attendance_date, 'YYYY-MM-DD') === today
        );
        setTodayAttendance(todayRecord || null);
        if (!todayRecord) {
          fetchLocation();
        }
      } catch (error) {
        console.error('Failed to check today attendance:', error);
      } finally {
        setLoading(false);
      }
    };
    checkTodayAttendance();
  }, [fetchLocation]);

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          message.error('Failed to capture image from camera');
          return;
        }
        const file = new File([blob], `attendance-capture-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        if (capturedPreview) {
          URL.revokeObjectURL(capturedPreview);
        }
        setCapturedFile(file);
        setCapturedPreview(URL.createObjectURL(blob));
        stopCamera();
      },
      'image/jpeg',
      0.92
    );
  };

  const handleRetakePhoto = () => {
    if (capturedPreview) {
      URL.revokeObjectURL(capturedPreview);
    }
    setCapturedFile(null);
    setCapturedPreview(null);
    startCamera();
  };

  const handleModeChange = (mode: PhotoMode) => {
    setPhotoMode(mode);
    if (mode === 'upload') {
      stopCamera();
    }
  };

  const handleStartEdit = () => {
    if (!todayAttendance) return;
    setNotes(todayAttendance.notes || '');
    if (todayAttendance.latitude != null && todayAttendance.longitude != null) {
      setCoords({
        latitude: Number(todayAttendance.latitude),
        longitude: Number(todayAttendance.longitude),
      });
    } else {
      fetchLocation();
    }
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    stopCamera();
    setIsEditing(false);
    setFileList([]);
    setCapturedFile(null);
    if (capturedPreview) {
      URL.revokeObjectURL(capturedPreview);
      setCapturedPreview(null);
    }
  };

  const handleSubmit = async () => {
    const activeFile =
      photoMode === 'camera' ? capturedFile : fileList[0]?.originFileObj || null;

    if (!isEditing && !activeFile) {
      message.warning(
        photoMode === 'camera'
          ? 'Please take a live photo first'
          : 'Please upload a photo first'
      );
      return;
    }

    const formData = new FormData();
    if (activeFile) {
      formData.append('photo', activeFile);
    }
    formData.append('notes', notes.trim());

    // Use already-pinpointed coordinates or attempt a fresh lookup
    let finalCoords = coords;
    if (!finalCoords && navigator.geolocation) {
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 5000,
          });
        });
        finalCoords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };
        setCoords(finalCoords);
      } catch {
        // Geolocation not available, proceed without coordinates
      }
    }

    if (finalCoords) {
      formData.append('latitude', finalCoords.latitude.toString());
      formData.append('longitude', finalCoords.longitude.toString());
    }

    setSubmitting(true);
    try {
      const attendance =
        isEditing && todayAttendance
          ? await attendanceService.update(todayAttendance.id, formData)
          : await attendanceService.submit(formData);
      message.success(
        isEditing
          ? 'Attendance updated successfully!'
          : 'Attendance submitted successfully!'
      );
      stopCamera();
      setTodayAttendance(attendance);
      setIsEditing(false);
      setFileList([]);
      setCapturedFile(null);
      if (capturedPreview) {
        URL.revokeObjectURL(capturedPreview);
        setCapturedPreview(null);
      }
      setNotes('');
    } catch (error) {
      message.error(
        getErrorMessage(
          error,
          isEditing ? 'Failed to update attendance' : 'Failed to submit attendance'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (todayAttendance && !isEditing) {
    return (
      <Result
        status="success"
        title="Attendance Already Submitted Today"
        subTitle={`You clocked in at ${todayAttendance.clock_in_time} on ${formatDate(todayAttendance.attendance_date, 'DD MMMM YYYY')}`}
        extra={
          <Space direction="vertical" size="middle" align="center">
            {todayAttendance.photo_url && (
              <img
                src={photoSrc(todayAttendance.photo_url)}
                alt="Today's attendance"
                style={{
                  maxWidth: 260,
                  maxHeight: 200,
                  objectFit: 'cover',
                  borderRadius: 8,
                  border: '1px solid #d9d9d9',
                }}
              />
            )}
            {todayAttendance.notes && (
              <Text type="secondary">Notes: {todayAttendance.notes}</Text>
            )}
            {todayAttendance.latitude != null && todayAttendance.longitude != null && (
              <Text type="secondary">
                <EnvironmentOutlined /> Location:{' '}
                <a
                  href={`https://www.google.com/maps?q=${todayAttendance.latitude},${todayAttendance.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {Number(todayAttendance.latitude).toFixed(6)},{' '}
                  {Number(todayAttendance.longitude).toFixed(6)}
                </a>
              </Text>
            )}
            <Space wrap>
              <Button type="primary" icon={<EditOutlined />} onClick={handleStartEdit}>
                Edit Today's Attendance
              </Button>
              <Button
                icon={<MedicineBoxOutlined />}
                onClick={() => setWfhModalOpen(true)}
              >
                Request WFH (Sakit Besok)
              </Button>
            </Space>
            <WfhRequestModal
              open={wfhModalOpen}
              onClose={() => setWfhModalOpen(false)}
            />
          </Space>
        }
      />
    );
  }

  const osmEmbedUrl = coords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${(coords.longitude - 0.004).toFixed(6)}%2C${(coords.latitude - 0.003).toFixed(6)}%2C${(coords.longitude + 0.004).toFixed(6)}%2C${(coords.latitude + 0.003).toFixed(6)}&layer=mapnik&marker=${coords.latitude}%2C${coords.longitude}`
    : null;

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
        <Title level={4} style={{ margin: 0 }}>
          {isEditing ? 'Edit Today’s Attendance' : 'Submit Attendance'}
        </Title>
        <Button
          type="default"
          icon={<MedicineBoxOutlined style={{ color: '#2563eb' }} />}
          onClick={() => setWfhModalOpen(true)}
        >
          Request WFH (Sakit Besok)
        </Button>
      </div>

      <Card style={{ maxWidth: 650, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <Title level={2} style={{ marginBottom: 0 }}>
            {currentTime.format('HH:mm:ss')}
          </Title>
          <Text type="secondary" style={{ fontSize: 16 }}>
            {currentTime.format('dddd, DD MMMM YYYY')}
          </Text>
        </div>

        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          {isEditing && todayAttendance?.photo_url && !capturedPreview && fileList.length === 0 && (
            <div style={{ textAlign: 'center' }}>
              <Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
                Current Photo (take or upload a new photo below only if you want to replace it)
              </Text>
              <img
                src={photoSrc(todayAttendance.photo_url)}
                alt="Current attendance"
                style={{
                  maxHeight: 160,
                  borderRadius: 8,
                  border: '1px solid #d9d9d9',
                }}
              />
            </div>
          )}

          {/* Photo Section: Live Camera or File Upload */}
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <Text strong>
                <CameraOutlined /> Attendance Photo <Text type="danger">*</Text>
              </Text>
              <Radio.Group
                value={photoMode}
                onChange={(e) => handleModeChange(e.target.value)}
                optionType="button"
                buttonStyle="solid"
                size="small"
              >
                <Radio.Button value="camera">
                  <VideoCameraOutlined /> Take Live Picture
                </Radio.Button>
                <Radio.Button value="upload">
                  <UploadOutlined /> Upload File
                </Radio.Button>
              </Radio.Group>
            </div>

            {photoMode === 'camera' ? (
              <div
                style={{
                  border: '1px dashed #2e3446',
                  borderRadius: 8,
                  padding: 16,
                  textAlign: 'center',
                  background: '#12151c',
                }}
              >
                {cameraError && (
                  <Alert
                    type="error"
                    showIcon
                    message={cameraError}
                    style={{ marginBottom: 12, textAlign: 'left' }}
                  />
                )}

                {capturedPreview ? (
                  <div>
                    <img
                      src={capturedPreview}
                      alt="Captured attendance"
                      style={{
                        width: '100%',
                        maxHeight: 320,
                        objectFit: 'contain',
                        borderRadius: 8,
                        marginBottom: 12,
                        background: '#000',
                      }}
                    />
                    <div>
                      <Button icon={<RedoOutlined />} onClick={handleRetakePhoto}>
                        Retake Picture
                      </Button>
                    </div>
                  </div>
                ) : cameraActive ? (
                  <div>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      style={{
                        width: '100%',
                        maxHeight: 320,
                        borderRadius: 8,
                        background: '#000',
                        marginBottom: 12,
                        transform: 'scaleX(-1)',
                      }}
                    />
                    <div>
                      <Space>
                        <Button
                          type="primary"
                          icon={<CameraOutlined />}
                          onClick={handleCapturePhoto}
                        >
                          Capture Photo
                        </Button>
                        <Button icon={<StopOutlined />} onClick={stopCamera}>
                          Stop Camera
                        </Button>
                      </Space>
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: '24px 0' }}>
                    <VideoCameraOutlined
                      style={{ fontSize: 40, color: '#1677ff', marginBottom: 12 }}
                    />
                    <div style={{ marginBottom: 12 }}>
                      <Text type="secondary">
                        Use your device camera to take a live photo for WFH attendance
                      </Text>
                    </div>
                    <Button
                      type="primary"
                      icon={<CameraOutlined />}
                      onClick={startCamera}
                    >
                      Open Camera
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <Upload
                listType="picture-card"
                fileList={fileList}
                beforeUpload={() => false}
                onChange={({ fileList: newFileList }) => setFileList(newFileList.slice(-1))}
                accept="image/*"
                maxCount={1}
              >
                {fileList.length === 0 && (
                  <div>
                    <UploadOutlined />
                    <div style={{ marginTop: 8 }}>Upload Photo</div>
                  </div>
                )}
              </Upload>
            )}
          </div>

          {/* Location Mini-Map Section */}
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <Text strong>
                <EnvironmentOutlined /> Your Attendance Location
              </Text>
              <Button
                size="small"
                icon={<ReloadOutlined />}
                loading={locating}
                onClick={fetchLocation}
              >
                Refresh Location
              </Button>
            </div>

            {locating && !coords ? (
              <div
                style={{
                  border: '1px solid #242936',
                  borderRadius: 8,
                  padding: 24,
                  textAlign: 'center',
                  background: '#12151c',
                }}
              >
                <Spin size="small" />{' '}
                <Text type="secondary" style={{ marginLeft: 8 }}>
                  Pinpointing your exact GPS location...
                </Text>
              </div>
            ) : coords && osmEmbedUrl ? (
              <div
                style={{
                  border: '1px solid #242936',
                  borderRadius: 8,
                  overflow: 'hidden',
                  background: '#12151c',
                }}
              >
                <iframe
                  title="Attendance Location Mini Map"
                  width="100%"
                  height="220"
                  style={{ border: 0, display: 'block' }}
                  src={osmEmbedUrl}
                />
                <div
                  style={{
                    padding: '8px 12px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    background: '#12151c',
                    borderTop: '1px solid #242936',
                  }}
                >
                  <Space size="small" wrap>
                    <Tag color="green" icon={<EnvironmentOutlined />}>
                      {coords.latitude.toFixed(6)}, {coords.longitude.toFixed(6)}
                    </Tag>
                    {coords.accuracy != null && (
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        (Accuracy: ±{Math.round(coords.accuracy)}m)
                      </Text>
                    )}
                  </Space>
                  <a
                    href={`https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontSize: 12 }}
                  >
                    Open in Google Maps
                  </a>
                </div>
              </div>
            ) : (
              <Alert
                type="warning"
                showIcon
                message="Location not detected"
                description={
                  locationError ||
                  'Please allow browser location access and click "Refresh Location" to pinpoint where your attendance is taken.'
                }
              />
            )}
          </div>

          {/* Notes Section */}
          <div>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>
              Notes (Optional)
            </Text>
            <TextArea
              rows={3}
              placeholder="Add any notes about your work today..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <Space direction="vertical" style={{ width: '100%' }}>
            <Button
              type="primary"
              icon={<SendOutlined />}
              size="large"
              block
              loading={submitting}
              onClick={handleSubmit}
            >
              {isEditing ? 'Save Attendance Changes' : 'Submit Attendance'}
            </Button>
            {isEditing && (
              <Button size="large" block onClick={handleCancelEdit}>
                Cancel Edit
              </Button>
            )}
          </Space>
        </Space>
      </Card>

      <WfhRequestModal
        open={wfhModalOpen}
        onClose={() => setWfhModalOpen(false)}
      />
    </div>
  );
};

export default SubmitAttendance;
