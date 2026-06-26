import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  LogIn, Mail, Lock, Eye, EyeOff, AlertCircle, 
  Shield, Users, Calendar, Utensils,
  RefreshCw, CheckCircle, XCircle, Plus, Edit2,
  UserCog, Save, Trash2, Key, UserPlus, User,
  Smartphone, Building2, Crown, Settings, LogOut,
  Briefcase, Phone, AtSign, UserCheck, Star, Heart,
  Database, Server, Wifi, Zap,
  Unlock, LockKeyhole, Filter, SortAsc, SortDesc,
  SearchIcon
} from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const Login = ({ onLogin }) => {
  const navigate = useNavigate();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockTimeRemaining, setLockTimeRemaining] = useState(0);
  
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [unlockEmail, setUnlockEmail] = useState('');
  const [unlockCode, setUnlockCode] = useState('');
  const [unlockMessage, setUnlockMessage] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [isUnlocking, setIsUnlocking] = useState(false);
  
  const [showAdminManagement, setShowAdminManagement] = useState(false);
  const [admins, setAdmins] = useState([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminSuccess, setAdminSuccess] = useState('');
  
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [filterRole, setFilterRole] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminModalMode, setAdminModalMode] = useState('add');
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [adminFormData, setAdminFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'super_admin',
    department: 'management',
    phone: ''
  });
  const [passwordChangeData, setPasswordChangeData] = useState({
    newPassword: '',
    confirmPassword: ''
  });
  const [submittingAdmin, setSubmittingAdmin] = useState(false);
  
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editProfileData, setEditProfileData] = useState({
    id: '',
    name: '',
    email: '',
    phone: '',
    department: '',
    role: '',
    avatar: ''
  });
  const [passwordChangeDataProfile, setPasswordChangeDataProfile] = useState({
    id: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [editProfileError, setEditProfileError] = useState('');
  const [editProfileSuccess, setEditProfileSuccess] = useState('');
  const [submittingProfile, setSubmittingProfile] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [currentAdmin, setCurrentAdmin] = useState(null);
  const [showPasswordFields, setShowPasswordFields] = useState({
    current: false,
    new: false,
    confirm: false
  });

  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [securityCode, setSecurityCode] = useState('');
  const [pendingAction, setPendingAction] = useState(null);
  const [pendingData, setPendingData] = useState(null);
  const [securityModalMessage, setSecurityModalMessage] = useState('');
  const [securityModalTitle, setSecurityModalTitle] = useState('');

  const getProfileIcon = (role, size = 48) => {
    switch (role) {
      case 'super_admin':
        return <Crown size={size} className="text-yellow-400" />;
      case 'manager':
        return <Star size={size} className="text-blue-400" />;
      case 'support':
        return <Heart size={size} className="text-green-400" />;
      default:
        return <User size={size} className="text-gray-400" />;
    }
  };

  const getRoleIcon = (role, size = 20) => {
    switch (role) {
      case 'super_admin':
        return <Crown size={size} className="text-purple-600" />;
      case 'manager':
        return <Star size={size} className="text-blue-600" />;
      case 'support':
        return <Heart size={size} className="text-green-600" />;
      default:
        return <User size={size} className="text-gray-600" />;
    }
  };

  const getRoleGradient = (role) => {
    switch (role) {
      case 'super_admin':
        return 'from-purple-500 to-pink-500';
      case 'manager':
        return 'from-blue-500 to-cyan-500';
      case 'support':
        return 'from-green-500 to-emerald-500';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  const getStatusIcon = (isActive) => {
    return isActive ? 
      <CheckCircle size={12} className="text-green-500" /> : 
      <XCircle size={12} className="text-red-500" />;
  };

  const getFilteredAdmins = () => {
    let filtered = [...admins];
    
    if (filterRole !== 'all') {
      filtered = filtered.filter(admin => admin.role === filterRole);
    }
    
    if (filterStatus !== 'all') {
      filtered = filtered.filter(admin => 
        filterStatus === 'active' ? admin.isActive : !admin.isActive
      );
    }
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(admin => 
        admin.name.toLowerCase().includes(term) || 
        admin.email.toLowerCase().includes(term)
      );
    }
    
    filtered.sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];
      if (sortBy === 'name') {
        aVal = a.name.toLowerCase();
        bVal = b.name.toLowerCase();
      }
      if (sortBy === 'email') {
        aVal = a.email.toLowerCase();
        bVal = b.email.toLowerCase();
      }
      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    
    return filtered;
  };

  useEffect(() => {
    const attempts = localStorage.getItem('login_attempts');
    const lockUntil = localStorage.getItem('lock_until');
    
    if (lockUntil && parseInt(lockUntil) > Date.now()) {
      setIsLocked(true);
      const remaining = Math.ceil((parseInt(lockUntil) - Date.now()) / (60 * 1000));
      setLockTimeRemaining(remaining);
    }
    
    if (attempts) {
      setLoginAttempts(parseInt(attempts));
    }

    const token = localStorage.getItem('adminToken');
    const adminUser = localStorage.getItem('adminUser');
    if (token && adminUser) {
      try {
        const user = JSON.parse(adminUser);
        setCurrentAdmin(user);
      } catch (e) {
        console.error('Error parsing admin user', e);
      }
    }
  }, []);

  useEffect(() => {
    let timer;
    if (isLocked && lockTimeRemaining > 0) {
      timer = setInterval(() => {
        setLockTimeRemaining(prev => {
          if (prev <= 1) {
            setIsLocked(false);
            localStorage.removeItem('lock_until');
            localStorage.setItem('login_attempts', '0');
            return 0;
          }
          return prev - 1;
        });
      }, 60000);
    }
    return () => clearInterval(timer);
  }, [isLocked, lockTimeRemaining]);

  const openSecurityModal = (title, message, action, data = null) => {
    setSecurityModalTitle(title);
    setSecurityModalMessage(message);
    setPendingAction(() => action);
    setPendingData(data);
    setSecurityCode('');
    setShowSecurityModal(true);
  };

  const closeSecurityModal = () => {
    setShowSecurityModal(false);
    setSecurityCode('');
    setPendingAction(null);
    setPendingData(null);
    setSecurityModalTitle('');
    setSecurityModalMessage('');
  };

  const openUnlockModal = () => {
    setUnlockEmail('');
    setUnlockCode('');
    setUnlockMessage('');
    setUnlockError('');
    setShowUnlockModal(true);
  };

  const closeUnlockModal = () => {
    setShowUnlockModal(false);
    setUnlockEmail('');
    setUnlockCode('');
    setUnlockMessage('');
    setUnlockError('');
  };

  const handleUnlockAccount = async (e) => {
    e.preventDefault();
    
    if (!unlockEmail) {
      setUnlockError('Please enter your email address');
      return;
    }
    
    if (!unlockCode) {
      setUnlockError('Please enter the master security code');
      return;
    }
    
    setIsUnlocking(true);
    setUnlockError('');
    setUnlockMessage('');
    
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/unlock-account`, {
        email: unlockEmail.trim().toLowerCase(),
        securityCode: unlockCode
      });
      
      if (response.data.success) {
        setUnlockMessage('Account unlocked successfully! You can now login.');
        setLoginAttempts(0);
        setIsLocked(false);
        localStorage.removeItem('lock_until');
        localStorage.setItem('login_attempts', '0');
        
        setTimeout(() => {
          closeUnlockModal();
        }, 3000);
      } else {
        setUnlockError(response.data.message || 'Failed to unlock account');
      }
    } catch (error) {
      setUnlockError(error.response?.data?.message || 'Network error. Please try again');
    } finally {
      setIsUnlocking(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    
    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    
    if (isLocked) {
      setLoginError(`Account is locked. Please try again after ${lockTimeRemaining} minutes or use "Unlock Account"`);
      return;
    }
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/auth/login`, { 
        email: email.trim().toLowerCase(), 
        password 
      });

      if (response.data.success) {
        localStorage.setItem('login_attempts', '0');
        setLoginAttempts(0);
        
        const { token, user } = response.data;
        
        localStorage.setItem('adminToken', token);
        localStorage.setItem('adminUser', JSON.stringify(user));
        setCurrentAdmin(user);
        
        if (onLogin) {
          onLogin(user, token);
        }
        
        localStorage.setItem('last_login', new Date().toISOString());
        
        navigate('/');
      } else {
        throw new Error(response.data.message || 'Login failed');
      }
    } catch (error) {
      const newAttempts = loginAttempts + 1;
      setLoginAttempts(newAttempts);
      localStorage.setItem('login_attempts', newAttempts.toString());
      
      if (newAttempts >= 5) {
        const lockTime = Date.now() + 60 * 60 * 1000;
        localStorage.setItem('lock_until', lockTime.toString());
        setIsLocked(true);
        setLockTimeRemaining(60);
        setLoginError('Too many failed attempts. Account locked for 1 hour');
      } else {
        setLoginError(error.response?.data?.message || 'Invalid email or password');
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  const fetchAdmins = async () => {
    setLoadingAdmins(true);
    setAdminError('');
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.get(`${API_BASE_URL}/admin/admins`, {
        params: { limit: 50 },
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setAdmins(response.data.data);
        console.log(`✅ Loaded ${response.data.data.length} admins`);
      } else {
        setAdminError(response.data.message || 'Failed to load admins');
      }
    } catch (error) {
      console.error('❌ Fetch admins error:', error);
      setAdminError(error.response?.data?.message || 'Error loading admins');
    } finally {
      setLoadingAdmins(false);
    }
  };

  const handleOpenAdminManagement = () => {
    setShowAdminManagement(true);
    fetchAdmins();
  };

  const handleOpenAdminModal = (mode, admin = null) => {
    setAdminModalMode(mode);
    setSelectedAdmin(admin);
    setAdminError('');
    setAdminSuccess('');
    
    if (mode === 'add') {
      setAdminFormData({
        name: '',
        email: '',
        password: '',
        role: 'super_admin',
        department: 'management',
        phone: ''
      });
    } else if (mode === 'edit' && admin) {
      setAdminFormData({
        name: admin.name || '',
        email: admin.email || '',
        password: '',
        role: 'super_admin',
        department: admin.department || 'management',
        phone: admin.phone || ''
      });
    } else if (mode === 'changePassword' && admin) {
      setPasswordChangeData({
        newPassword: '',
        confirmPassword: ''
      });
    }
    
    setShowAdminModal(true);
  };

  const executeCreateAdmin = async (code) => {
    setSubmittingAdmin(true);
    setAdminError('');
    
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.post(`${API_BASE_URL}/admin/admins`, {
        ...adminFormData,
        securityCode: code
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setAdminSuccess('Admin created successfully!');
        setTimeout(() => {
          setShowAdminModal(false);
          fetchAdmins();
          setAdminSuccess('');
          closeSecurityModal();
        }, 1500);
      }
    } catch (error) {
      if (error.response?.data?.requiresVerification) {
        openSecurityModal(
          'Security Verification Required',
          error.response.data.message || 'Master security code is required to create a new admin',
          executeCreateAdmin,
          null
        );
        setAdminError('');
      } else {
        setAdminError(error.response?.data?.message || 'Failed to create admin');
      }
    } finally {
      setSubmittingAdmin(false);
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    if (!adminFormData.name || !adminFormData.email || !adminFormData.password) {
      setAdminError('Name, email, and password are required');
      return;
    }
    if (adminFormData.password.length < 6) {
      setAdminError('Password must be at least 6 characters');
      return;
    }
    
    openSecurityModal(
      'Create New Admin - Security Verification',
      'Master security code is required to create a new admin account.',
      executeCreateAdmin,
      null
    );
  };

  const executeUpdateAdmin = async (code) => {
    setSubmittingAdmin(true);
    setAdminError('');
    
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.put(`${API_BASE_URL}/admin/admins/${selectedAdmin._id}`, {
        name: adminFormData.name,
        email: adminFormData.email,
        department: adminFormData.department,
        phone: adminFormData.phone,
        securityCode: code
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setAdminSuccess('Admin updated successfully!');
        setTimeout(() => {
          setShowAdminModal(false);
          fetchAdmins();
          setAdminSuccess('');
          closeSecurityModal();
        }, 1500);
      }
    } catch (error) {
      if (error.response?.data?.requiresVerification) {
        openSecurityModal(
          'Security Verification Required',
          error.response.data.message || 'Master security code is required to update admin',
          executeUpdateAdmin,
          null
        );
        setAdminError('');
      } else {
        setAdminError(error.response?.data?.message || 'Failed to update admin');
      }
    } finally {
      setSubmittingAdmin(false);
    }
  };

  const handleUpdateAdmin = async (e) => {
    e.preventDefault();
    if (!adminFormData.name || !adminFormData.email) {
      setAdminError('Name and email are required');
      return;
    }
    
    openSecurityModal(
      'Update Admin - Security Verification',
      `Master security code is required to update ${selectedAdmin?.name}'s information.`,
      executeUpdateAdmin,
      null
    );
  };

  const executeChangeAdminPassword = async (code) => {
    setSubmittingAdmin(true);
    setAdminError('');
    
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.post(`${API_BASE_URL}/admin/admins/${selectedAdmin._id}/change-password`, { 
        newPassword: passwordChangeData.newPassword,
        securityCode: code 
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setAdminSuccess('Password changed successfully!');
        setTimeout(() => {
          setShowAdminModal(false);
          setAdminSuccess('');
          closeSecurityModal();
        }, 1500);
      }
    } catch (error) {
      if (error.response?.data?.requiresVerification) {
        openSecurityModal(
          'Security Verification Required',
          error.response.data.message || 'Master security code is required to change password',
          executeChangeAdminPassword,
          null
        );
        setAdminError('');
      } else {
        setAdminError(error.response?.data?.message || 'Failed to change password');
      }
    } finally {
      setSubmittingAdmin(false);
    }
  };

  const handleChangeAdminPassword = async (e) => {
    e.preventDefault();
    if (!passwordChangeData.newPassword) {
      setAdminError('New password is required');
      return;
    }
    if (passwordChangeData.newPassword.length < 6) {
      setAdminError('Password must be at least 6 characters');
      return;
    }
    if (passwordChangeData.newPassword !== passwordChangeData.confirmPassword) {
      setAdminError('Passwords do not match');
      return;
    }
    
    openSecurityModal(
      'Change Password - Security Verification',
      `Master security code is required to change ${selectedAdmin?.name}'s password.`,
      executeChangeAdminPassword,
      null
    );
  };

  const executeToggleAdminStatus = async (admin, code) => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.patch(`${API_BASE_URL}/admin/admins/${admin._id}/toggle-status`, { 
        isActive: !admin.isActive,
        securityCode: code 
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        fetchAdmins();
        closeSecurityModal();
      }
    } catch (error) {
      if (error.response?.data?.requiresVerification) {
        openSecurityModal(
          'Security Verification Required',
          error.response.data.message || 'Master security code is required to toggle admin status',
          (code) => executeToggleAdminStatus(admin, code),
          null
        );
      } else {
        alert(error.response?.data?.message || 'Failed to toggle status');
      }
    }
  };

  const handleToggleAdminStatus = async (admin) => {
    if (!confirm(`Are you sure you want to ${admin.isActive ? 'deactivate' : 'activate'} ${admin.name}?`)) return;
    
    openSecurityModal(
      `${admin.isActive ? 'Deactivate' : 'Activate'} Admin - Security Verification`,
      `Master security code is required to ${admin.isActive ? 'deactivate' : 'activate'} ${admin.name}.`,
      (code) => executeToggleAdminStatus(admin, code),
      null
    );
  };

  const executeDeleteAdmin = async (admin, code) => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.delete(`${API_BASE_URL}/admin/admins/${admin._id}`, {
        data: { securityCode: code },
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        fetchAdmins();
        closeSecurityModal();
        alert('Admin deleted successfully');
      }
    } catch (error) {
      if (error.response?.data?.requiresVerification) {
        openSecurityModal(
          'Security Verification Required',
          error.response.data.message || 'Master security code is required to delete admin',
          (code) => executeDeleteAdmin(admin, code),
          null
        );
      } else {
        alert(error.response?.data?.message || 'Failed to delete admin');
      }
    }
  };

  const handleDeleteAdmin = async (admin) => {
    if (!confirm(`Are you sure you want to delete ${admin.name}? This action cannot be undone.`)) return;
    
    openSecurityModal(
      'Delete Admin - Security Verification',
      `Master security code is required to delete ${admin.name}. This action cannot be undone.`,
      (code) => executeDeleteAdmin(admin, code),
      null
    );
  };

  const handleOpenEditProfile = () => {
    setEditProfileError('');
    setEditProfileSuccess('');
    setShowEditPassword(false);
    setPasswordChangeDataProfile({
      id: currentAdmin?._id || '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    setShowPasswordFields({
      current: false,
      new: false,
      confirm: false
    });
    
    if (currentAdmin) {
      setEditProfileData({
        id: currentAdmin._id || '',
        name: currentAdmin.name || '',
        email: currentAdmin.email || '',
        phone: currentAdmin.phone || '',
        department: currentAdmin.department || 'management',
        role: currentAdmin.role || 'super_admin',
        avatar: currentAdmin.avatar || ''
      });
    }
    
    setShowEditProfile(true);
  };

  const executeProfileUpdate = async (code) => {
    setSubmittingProfile(true);
    setEditProfileError('');
    
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.put(`${API_BASE_URL}/admin/admins/profile/me`, {
        id: editProfileData.id,
        name: editProfileData.name.trim(),
        email: editProfileData.email.trim().toLowerCase(),
        phone: editProfileData.phone,
        department: editProfileData.department,
        securityCode: code
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        const updatedAdmin = response.data.data;
        localStorage.setItem('adminUser', JSON.stringify(updatedAdmin));
        setCurrentAdmin(updatedAdmin);
        setEditProfileSuccess('Profile updated successfully!');
        closeSecurityModal();
        
        if (showAdminManagement) {
          fetchAdmins();
        }
        
        setTimeout(() => {
          setEditProfileSuccess('');
        }, 3000);
      }
    } catch (error) {
      if (error.response?.data?.requiresVerification) {
        openSecurityModal(
          'Security Verification Required',
          error.response.data.message || 'Master security code is required to update your profile',
          executeProfileUpdate,
          null
        );
        setEditProfileError('');
      } else {
        setEditProfileError(error.response?.data?.message || 'Failed to update profile');
      }
    } finally {
      setSubmittingProfile(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    
    if (!editProfileData.name.trim()) {
      setEditProfileError('Name is required');
      return;
    }
    if (!editProfileData.email.trim()) {
      setEditProfileError('Email is required');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(editProfileData.email)) {
      setEditProfileError('Please enter a valid email address');
      return;
    }
    
    openSecurityModal(
      'Update Profile - Security Verification',
      'Master security code is required to change your profile information.',
      executeProfileUpdate,
      null
    );
  };

  const executePasswordChange = async (code) => {
    setSubmittingProfile(true);
    setEditProfileError('');
    
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.post(`${API_BASE_URL}/admin/admins/profile/change-password`, {
        id: passwordChangeDataProfile.id,
        currentPassword: passwordChangeDataProfile.currentPassword,
        newPassword: passwordChangeDataProfile.newPassword,
        securityCode: code
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setEditProfileSuccess('Password changed successfully! Please login again.');
        closeSecurityModal();
        
        setPasswordChangeDataProfile({
          id: '',
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
        
        setTimeout(() => {
          localStorage.removeItem('adminToken');
          localStorage.removeItem('adminUser');
          setShowEditProfile(false);
          window.location.href = '/login';
        }, 3000);
      }
    } catch (error) {
      if (error.response?.data?.requiresVerification) {
        openSecurityModal(
          'Security Verification Required',
          error.response.data.message || 'Master security code is required to change your password',
          executePasswordChange,
          null
        );
        setEditProfileError('');
      } else {
        setEditProfileError(error.response?.data?.message || 'Failed to change password');
      }
    } finally {
      setSubmittingProfile(false);
    }
  };

  const handleChangeMyPassword = async (e) => {
    e.preventDefault();
    
    if (!passwordChangeDataProfile.currentPassword) {
      setEditProfileError('Current password is required');
      return;
    }
    if (!passwordChangeDataProfile.newPassword) {
      setEditProfileError('New password is required');
      return;
    }
    if (passwordChangeDataProfile.newPassword.length < 6) {
      setEditProfileError('New password must be at least 6 characters');
      return;
    }
    if (passwordChangeDataProfile.newPassword !== passwordChangeDataProfile.confirmPassword) {
      setEditProfileError('New passwords do not match');
      return;
    }
    
    openSecurityModal(
      'Change Password - Security Verification',
      'Master security code is required to change your password.',
      executePasswordChange,
      null
    );
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'super_admin': return 'bg-purple-100 text-purple-800';
      case 'manager': return 'bg-blue-100 text-blue-800';
      case 'support': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleName = (role) => {
    switch (role) {
      case 'super_admin': return 'Super Admin';
      case 'manager': return 'Manager';
      case 'support': return 'Support';
      default: return 'Viewer';
    }
  };

  const getDepartmentName = (dept) => {
    const departments = {
      management: 'Management',
      support: 'Support',
      finance: 'Finance',
      operations: 'Operations',
      marketing: 'Marketing'
    };
    return departments[dept] || dept || 'Management';
  };

  const filteredAdmins = getFilteredAdmins();

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative bg-gradient-to-br from-blue-50 to-indigo-50">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob bg-blue-400"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000 bg-purple-400"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000 bg-indigo-400"></div>
      </div>

      <div className="relative w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden backdrop-blur-xl backdrop-filter bg-white/90">
        <div className="flex flex-col lg:flex-row">
          
          <div className="lg:w-1/2 bg-gradient-to-br from-blue-600 to-indigo-700 p-8 lg:p-12 text-white">
            <div className="h-full flex flex-col">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                  <Shield size={24} className="text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">SmartTable</h1>
                  <p className="text-blue-100 text-sm">Admin Portal</p>
                </div>
              </div>

              <div className="space-y-6 mb-8">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/10 rounded-lg">
                    <Users size={20} />
                  </div>
                  <div>
                    <h3 className="font-semibold">User Management</h3>
                    <p className="text-sm text-blue-100">Manage all platform users</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/10 rounded-lg">
                    <Utensils size={20} />
                  </div>
                  <div>
                    <h3 className="font-semibold">Restaurant Control</h3>
                    <p className="text-sm text-blue-100">Oversee partner restaurants</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/10 rounded-lg">
                    <Calendar size={20} />
                  </div>
                  <div>
                    <h3 className="font-semibold">Booking Monitoring</h3>
                    <p className="text-sm text-blue-100">Real-time booking insights</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/10 rounded-lg">
                    <Shield size={20} />
                  </div>
                  <div>
                    <h3 className="font-semibold">Secure Access</h3>
                    <p className="text-sm text-blue-100">Role-based permissions</p>
                  </div>
                </div>
              </div>

              <div className="mt-auto grid grid-cols-3 gap-4 pt-8 border-t border-white/20">
                <div className="text-center">
                  <p className="text-2xl font-bold">1.2k+</p>
                  <p className="text-xs text-blue-100">Restaurants</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">45k+</p>
                  <p className="text-xs text-blue-100">Users</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">12k+</p>
                  <p className="text-xs text-blue-100">Bookings</p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs text-blue-100">
                <Shield size={12} />
                <span>256-bit SSL Encrypted</span>
                <span className="w-1 h-1 bg-blue-300 rounded-full"></span>
                <span>ISO 27001 Certified</span>
              </div>
            </div>
          </div>

          <div className="lg:w-1/2 p-8 lg:p-12 text-gray-800">
            <div className="max-w-sm mx-auto">
              <>
                <div className="flex justify-between items-center mb-2">
                  <h2 className="text-2xl font-bold text-gray-800">
                    Welcome Back!
                  </h2>
                  <button
                    onClick={handleOpenAdminManagement}
                    className="flex items-center gap-1 px-2 py-1 text-xs text-blue-600 hover:text-blue-700 transition"
                  >
                    <Shield size={14} />
                    <span>Manage Admins</span>
                  </button>
                </div>
                <p className="text-sm mb-8 text-gray-600">
                  Sign in to access the admin dashboard
                </p>

                {loginError && (
                  <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                    <AlertCircle size={16} className="text-red-600" />
                    <p className="text-xs text-red-600">{loginError}</p>
                  </div>
                )}

                {isLocked && (
                  <div className="mb-6 p-3 bg-orange-50 border border-orange-200 rounded-lg flex items-center gap-2">
                    <XCircle size={16} className="text-orange-600" />
                    <p className="text-xs text-orange-600">
                      Account locked. Try again in {lockTimeRemaining} minutes
                    </p>
                    <button
                      onClick={openUnlockModal}
                      className="mt-2 text-xs text-orange-600 hover:text-orange-800 underline flex items-center gap-1"
                    >
                      <Unlock size={12} />
                      Unlock Account
                    </button>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-gray-700">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={isLocked}
                        className={`w-full pl-10 pr-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 transition bg-white border-gray-200 text-gray-800 focus:ring-blue-500/20 ${
                          errors.email ? 'border-red-300 focus:border-red-500' : ''
                        } ${isLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
                        placeholder="admin@smarttable.com"
                      />
                    </div>
                    {errors.email && (
                      <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1 text-gray-700">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={isLocked}
                        className={`w-full pl-10 pr-10 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 transition bg-white border-gray-200 text-gray-800 focus:ring-blue-500/20 ${
                          errors.password ? 'border-red-300 focus:border-red-500' : ''
                        } ${isLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        disabled={isLocked}
                        className={`absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 ${isLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="mt-1 text-xs text-red-600">{errors.password}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-xs text-gray-600">
                        Remember me
                      </span>
                    </label>
                    {!isLocked && (
                      <button
                        type="button"
                        onClick={openUnlockModal}
                        className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1"
                      >
                        <Unlock size={12} />
                        Forgot Password / Unlock
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || isLocked}
                    className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg text-sm font-medium hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Signing in...</span>
                      </>
                    ) : (
                      <>
                        <LogIn size={16} />
                        <span>Sign In</span>
                      </>
                    )}
                  </button>
                </form>

                {loginAttempts > 0 && loginAttempts < 5 && (
                  <div className="mt-4 text-center">
                    <p className="text-xs text-yellow-600">
                      {5 - loginAttempts} login attempts remaining
                    </p>
                  </div>
                )}
              </>
            </div>
          </div>
        </div>
      </div>

      {showAdminManagement && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-6xl max-h-[85vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <Database size={24} className="text-blue-600" />
                <h2 className="text-xl font-bold text-gray-900">Admin Management</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleOpenEditProfile}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition"
                >
                  <UserCog size={16} />
                  Edit My Profile
                </button>
                <button
                  onClick={() => handleOpenAdminModal('add')}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  <UserPlus size={16} />
                  Add Admin
                </button>
                <button
                  onClick={() => setShowAdminManagement(false)}
                  className="p-2 text-gray-400 hover:text-gray-600"
                >
                  <XCircle size={20} />
                </button>
              </div>
            </div>
            
            <div className="p-4 border-b bg-gray-50">
              <div className="flex flex-wrap gap-3 items-center">
                <div className="flex items-center gap-2">
                  <Filter size={16} className="text-gray-500" />
                  <span className="text-sm text-gray-600">Filters:</span>
                </div>
                
                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="px-3 py-1.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Roles</option>
                  <option value="super_admin">Super Admin</option>
                </select>
                
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-3 py-1.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
                
                <div className="relative flex-1 max-w-xs">
                  <SearchIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by name or email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    onClick={() => {
                      if (sortBy === 'name') {
                        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                      } else {
                        setSortBy('name');
                        setSortOrder('asc');
                      }
                    }}
                    className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition ${sortBy === 'name' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-200'}`}
                  >
                    <User size={12} />
                    Name
                    {sortBy === 'name' && (sortOrder === 'asc' ? <SortAsc size={12} /> : <SortDesc size={12} />)}
                  </button>
                  <button
                    onClick={() => {
                      if (sortBy === 'email') {
                        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                      } else {
                        setSortBy('email');
                        setSortOrder('asc');
                      }
                    }}
                    className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition ${sortBy === 'email' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-200'}`}
                  >
                    <Mail size={12} />
                    Email
                    {sortBy === 'email' && (sortOrder === 'asc' ? <SortAsc size={12} /> : <SortDesc size={12} />)}
                  </button>
                  <button
                    onClick={() => {
                      if (sortBy === 'role') {
                        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                      } else {
                        setSortBy('role');
                        setSortOrder('asc');
                      }
                    }}
                    className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition ${sortBy === 'role' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-200'}`}
                  >
                    <Shield size={12} />
                    Role
                    {sortBy === 'role' && (sortOrder === 'asc' ? <SortAsc size={12} /> : <SortDesc size={12} />)}
                  </button>
                </div>
              </div>
            </div>
            
            <div className="p-6">
              {adminError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                  <AlertCircle size={16} className="text-red-600" />
                  <p className="text-sm text-red-600">{adminError}</p>
                </div>
              )}
              
              {adminSuccess && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
                  <CheckCircle size={16} className="text-green-600" />
                  <p className="text-sm text-green-600">{adminSuccess}</p>
                </div>
              )}
              
              {loadingAdmins ? (
                <div className="flex justify-center py-12">
                  <RefreshCw size={32} className="animate-spin text-blue-600" />
                </div>
              ) : filteredAdmins.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  No admins found matching your criteria.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Admin</th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Role</th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Department</th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {filteredAdmins.map((admin) => (
                        <tr key={admin._id} className="hover:bg-gray-50 transition">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getRoleGradient(admin.role)} flex items-center justify-center shadow-sm`}>
                                {getRoleIcon(admin.role, 20)}
                              </div>
                              <div>
                                <p className="font-medium text-gray-900">{admin.name}</p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <Mail size={12} className="text-gray-400" />
                                  <p className="text-xs text-gray-500">{admin.email}</p>
                                </div>
                                {admin.phone && (
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <Phone size={12} className="text-gray-400" />
                                    <p className="text-xs text-gray-400">{admin.phone}</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleBadgeColor(admin.role)} inline-flex items-center gap-1`}>
                              {getRoleIcon(admin.role, 12)}
                              {getRoleName(admin.role)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <Briefcase size={12} className="text-gray-400" />
                              <span className="text-sm text-gray-600 capitalize">
                                {getDepartmentName(admin.department)}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                              admin.isActive 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {getStatusIcon(admin.isActive)}
                              {admin.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => handleOpenAdminModal('edit', admin)}
                                className="p-1.5 text-gray-500 hover:text-blue-600 transition rounded-lg hover:bg-blue-50"
                                title="Edit Admin"
                              >
                                <Edit2 size={16} />
                              </button>
                              <button
                                onClick={() => handleOpenAdminModal('changePassword', admin)}
                                className="p-1.5 text-gray-500 hover:text-orange-600 transition rounded-lg hover:bg-orange-50"
                                title="Change Password"
                              >
                                <Key size={16} />
                              </button>
                              <button
                                onClick={() => handleToggleAdminStatus(admin)}
                                className="p-1.5 text-gray-500 hover:text-yellow-600 transition rounded-lg hover:bg-yellow-50"
                                title={admin.isActive ? 'Deactivate' : 'Activate'}
                              >
                                {admin.isActive ? <XCircle size={16} /> : <CheckCircle size={16} />}
                              </button>
                              <button
                                onClick={() => handleDeleteAdmin(admin)}
                                className="p-1.5 text-gray-500 hover:text-red-600 transition rounded-lg hover:bg-red-50"
                                title="Delete Admin"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              
              {!loadingAdmins && filteredAdmins.length > 0 && (
                <div className="mt-4 pt-3 border-t flex justify-between items-center text-xs text-gray-500">
                  <div className="flex items-center gap-2">
                    <Users size={12} />
                    <span>Showing {filteredAdmins.length} of {admins.length} admins</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Crown size={12} className="text-purple-500" />
                      Total: {admins.length}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showAdminModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg">
            <div className="border-b px-5 py-3 flex justify-between items-center bg-gray-50 rounded-t-xl">
              <div className="flex items-center gap-2">
                {adminModalMode === 'add' ? (
                  <UserPlus size={18} className="text-blue-600" />
                ) : adminModalMode === 'edit' ? (
                  <Edit2 size={18} className="text-green-600" />
                ) : (
                  <Key size={18} className="text-orange-600" />
                )}
                <h3 className="text-base font-semibold text-gray-900">
                  {adminModalMode === 'add' && 'Add New Admin'}
                  {adminModalMode === 'edit' && `Edit ${selectedAdmin?.name}`}
                  {adminModalMode === 'changePassword' && `Change Password - ${selectedAdmin?.name}`}
                </h3>
              </div>
              <button onClick={() => setShowAdminModal(false)} className="text-gray-400 hover:text-gray-600">
                <XCircle size={18} />
              </button>
            </div>
            
            <div className="p-5">
              {adminError && (
                <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                  <AlertCircle size={14} className="text-red-600" />
                  <p className="text-xs text-red-600">{adminError}</p>
                </div>
              )}
              
              {adminSuccess && (
                <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
                  <CheckCircle size={14} className="text-green-600" />
                  <p className="text-xs text-green-600">{adminSuccess}</p>
                </div>
              )}
              
              {adminModalMode === 'changePassword' ? (
                <form onSubmit={handleChangeAdminPassword}>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        New Password
                      </label>
                      <input
                        type="password"
                        value={passwordChangeData.newPassword}
                        onChange={(e) => setPasswordChangeData(prev => ({ ...prev, newPassword: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Min 6 characters"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        value={passwordChangeData.confirmPassword}
                        onChange={(e) => setPasswordChangeData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Confirm new password"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 mt-5 pt-3 border-t">
                    <button
                      type="button"
                      onClick={() => setShowAdminModal(false)}
                      className="px-3 py-1.5 text-sm border rounded-lg text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingAdmin}
                      className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                    >
                      {submittingAdmin ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
                      Change Password
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={adminModalMode === 'add' ? handleCreateAdmin : handleUpdateAdmin}>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <span className="flex items-center gap-1">
                          <User size={12} />
                          Full Name *
                        </span>
                      </label>
                      <input
                        type="text"
                        value={adminFormData.name}
                        onChange={(e) => setAdminFormData(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter full name"
                        required
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <span className="flex items-center gap-1">
                          <AtSign size={12} />
                          Email *
                        </span>
                      </label>
                      <input
                        type="email"
                        value={adminFormData.email}
                        onChange={(e) => setAdminFormData(prev => ({ ...prev, email: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="admin@example.com"
                        required
                      />
                    </div>
                    {adminModalMode === 'add' && (
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          <span className="flex items-center gap-1">
                            <Lock size={12} />
                            Password *
                          </span>
                        </label>
                        <input
                          type="password"
                          value={adminFormData.password}
                          onChange={(e) => setAdminFormData(prev => ({ ...prev, password: e.target.value }))}
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Min 6 characters"
                          required
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <span className="flex items-center gap-1">
                          <Shield size={12} />
                          Role
                        </span>
                      </label>
                      <select
                        value={adminFormData.role}
                        onChange={(e) => setAdminFormData(prev => ({ ...prev, role: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="super_admin">Super Admin</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <span className="flex items-center gap-1">
                          <Briefcase size={12} />
                          Department
                        </span>
                      </label>
                      <select
                        value={adminFormData.department}
                        onChange={(e) => setAdminFormData(prev => ({ ...prev, department: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="management">Management</option>
                        <option value="support">Support</option>
                        <option value="finance">Finance</option>
                        <option value="operations">Operations</option>
                        <option value="marketing">Marketing</option>
                      </select>
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        <span className="flex items-center gap-1">
                          <Phone size={12} />
                          Phone (Optional)
                        </span>
                      </label>
                      <input
                        type="tel"
                        value={adminFormData.phone}
                        onChange={(e) => setAdminFormData(prev => ({ ...prev, phone: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="+966XXXXXXXXX"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 mt-4 pt-3 border-t">
                    <button
                      type="button"
                      onClick={() => setShowAdminModal(false)}
                      className="px-3 py-1.5 text-sm border rounded-lg text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingAdmin}
                      className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                    >
                      {submittingAdmin ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
                      {adminModalMode === 'add' ? 'Create Admin' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {showEditProfile && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[85vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <UserCog size={20} className="text-blue-600" />
                <h3 className="text-lg font-bold text-gray-900">Edit My Profile</h3>
              </div>
              <button onClick={() => {
                setShowEditProfile(false);
                setShowEditPassword(false);
                setEditProfileError('');
                setEditProfileSuccess('');
              }} className="text-gray-400 hover:text-gray-600">
                <XCircle size={20} />
              </button>
            </div>
            
            <div className="p-6">
              <div className="flex justify-center mb-6">
                <div className="relative">
                  <div className={`w-28 h-28 rounded-2xl bg-gradient-to-br ${getRoleGradient(editProfileData.role)} flex items-center justify-center shadow-lg transform transition-all duration-300 hover:scale-105`}>
                    {getProfileIcon(editProfileData.role, 48)}
                  </div>
                  <div className="absolute -bottom-2 -right-2 bg-white rounded-full p-1 shadow-md">
                    <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                      <Crown size={14} className="text-white" />
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500 mb-1">Current Role</p>
                <p className="text-sm font-medium text-gray-800">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${getRoleBadgeColor(editProfileData.role)}`}>
                    {getRoleIcon(editProfileData.role, 12)}
                    {getRoleName(editProfileData.role)}
                  </span>
                  <span className="ml-2 text-gray-600">• {getDepartmentName(editProfileData.department)}</span>
                </p>
              </div>
              
              {editProfileError && (
                <div className="mb-4 p-2 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-xs text-red-600">{editProfileError}</p>
                </div>
              )}
              
              {editProfileSuccess && (
                <div className="mb-4 p-2 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-xs text-green-600">{editProfileSuccess}</p>
                </div>
              )}
              
              {!showEditPassword ? (
                <form onSubmit={handleUpdateProfile}>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <span className="flex items-center gap-1">
                          <User size={14} />
                          Full Name *
                        </span>
                      </label>
                      <input
                        type="text"
                        value={editProfileData.name}
                        onChange={(e) => setEditProfileData(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <span className="flex items-center gap-1">
                          <Mail size={14} />
                          Email Address *
                        </span>
                      </label>
                      <input
                        type="email"
                        value={editProfileData.email}
                        onChange={(e) => setEditProfileData(prev => ({ ...prev, email: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <span className="flex items-center gap-1">
                          <Smartphone size={14} />
                          Phone Number
                        </span>
                      </label>
                      <input
                        type="tel"
                        value={editProfileData.phone}
                        onChange={(e) => setEditProfileData(prev => ({ ...prev, phone: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <span className="flex items-center gap-1">
                          <Building2 size={14} />
                          Department
                        </span>
                      </label>
                      <select
                        value={editProfileData.department}
                        onChange={(e) => setEditProfileData(prev => ({ ...prev, department: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="management">Management</option>
                        <option value="support">Support</option>
                        <option value="finance">Finance</option>
                        <option value="operations">Operations</option>
                        <option value="marketing">Marketing</option>
                      </select>
                    </div>
                  </div>
                  
                  <div className="flex justify-between gap-3 mt-6 pt-4 border-t">
                    <button
                      type="button"
                      onClick={() => setShowEditPassword(true)}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                    >
                      <Key size={16} />
                      Change Password
                    </button>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowEditProfile(false);
                          setShowEditPassword(false);
                        }}
                        className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingProfile}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                      >
                        {submittingProfile ? <RefreshCw size={16} className="animate-spin" /> : <Save size={16} />}
                        Save Changes
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleChangeMyPassword}>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Current Password *
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input
                          type={showPasswordFields.current ? 'text' : 'password'}
                          value={passwordChangeDataProfile.currentPassword}
                          onChange={(e) => setPasswordChangeDataProfile(prev => ({ ...prev, currentPassword: e.target.value }))}
                          className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswordFields(prev => ({ ...prev, current: !prev.current }))}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          {showPasswordFields.current ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        New Password *
                      </label>
                      <div className="relative">
                        <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input
                          type={showPasswordFields.new ? 'text' : 'password'}
                          value={passwordChangeDataProfile.newPassword}
                          onChange={(e) => setPasswordChangeDataProfile(prev => ({ ...prev, newPassword: e.target.value }))}
                          className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Min 6 characters"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswordFields(prev => ({ ...prev, new: !prev.new }))}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          {showPasswordFields.new ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Confirm New Password *
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input
                          type={showPasswordFields.confirm ? 'text' : 'password'}
                          value={passwordChangeDataProfile.confirmPassword}
                          onChange={(e) => setPasswordChangeDataProfile(prev => ({ ...prev, confirmPassword: e.target.value }))}
                          className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswordFields(prev => ({ ...prev, confirm: !prev.confirm }))}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          {showPasswordFields.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                    
                    <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded-lg">
                      <p>⚠️ After changing your password, you will be logged out and need to sign in again.</p>
                    </div>
                  </div>
                  
                  <div className="flex justify-between gap-3 mt-6 pt-4 border-t">
                    <button
                      type="button"
                      onClick={() => {
                        setShowEditPassword(false);
                        setPasswordChangeDataProfile({
                          id: '',
                          currentPassword: '',
                          newPassword: '',
                          confirmPassword: ''
                        });
                        setEditProfileError('');
                      }}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                    >
                      <UserCog size={16} />
                      Back to Profile
                    </button>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowEditProfile(false);
                          setShowEditPassword(false);
                        }}
                        className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingProfile}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                      >
                        {submittingProfile ? <RefreshCw size={16} className="animate-spin" /> : <Key size={16} />}
                        Change Password
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {showUnlockModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="border-b px-6 py-4 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Unlock size={20} className="text-orange-600" />
                <h3 className="text-lg font-bold text-gray-900">Unlock Account</h3>
              </div>
              <button onClick={closeUnlockModal} className="text-gray-400 hover:text-gray-600">
                <XCircle size={20} />
              </button>
            </div>
            
            <div className="p-6">
              <div className="text-center mb-4">
                <div className="w-16 h-16 mx-auto bg-orange-100 rounded-full flex items-center justify-center mb-3">
                  <LockKeyhole size={32} className="text-orange-600" />
                </div>
                <p className="text-sm text-gray-600 mb-2">
                  Your account has been locked due to multiple failed login attempts.
                </p>
                <p className="text-xs text-gray-500">
                  Enter the master security code to unlock your account.
                </p>
              </div>
              
              {unlockMessage && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
                  <CheckCircle size={16} className="text-green-600" />
                  <p className="text-xs text-green-600">{unlockMessage}</p>
                </div>
              )}
              
              {unlockError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                  <AlertCircle size={16} className="text-red-600" />
                  <p className="text-xs text-red-600">{unlockError}</p>
                </div>
              )}
              
              <form onSubmit={handleUnlockAccount} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input
                      type="email"
                      value={unlockEmail}
                      onChange={(e) => setUnlockEmail(e.target.value)}
                      className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                      placeholder="admin@smarttable.com"
                      required
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Master Security Code
                  </label>
                  <div className="relative">
                    <Shield className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input
                      type="password"
                      value={unlockCode}
                      onChange={(e) => setUnlockCode(e.target.value)}
                      className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono"
                      placeholder="Enter master security code"
                      required
                    />
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">
                    This code is stored in the server's environment variables
                  </p>
                </div>
                
                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={closeUnlockModal}
                    className="flex-1 px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUnlocking}
                    className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isUnlocking ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Unlocking...</span>
                      </>
                    ) : (
                      <>
                        <Unlock size={16} />
                        <span>Unlock Account</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showSecurityModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="border-b px-6 py-4 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Shield size={20} className="text-red-600" />
                <h3 className="text-lg font-bold text-gray-900">{securityModalTitle || 'Security Verification'}</h3>
              </div>
              <button onClick={closeSecurityModal} className="text-gray-400 hover:text-gray-600">
                <XCircle size={20} />
              </button>
            </div>
            
            <div className="p-6">
              <div className="text-center mb-4">
                <div className="w-16 h-16 mx-auto bg-red-100 rounded-full flex items-center justify-center mb-3">
                  <Shield size={32} className="text-red-600" />
                </div>
                <p className="text-sm text-gray-600 mb-2">
                  {securityModalMessage || 'This operation requires the master security code.'}
                </p>
                <p className="text-xs text-gray-500">
                  This code is stored in the server's environment variables and is required for security purposes.
                </p>
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Master Security Code
                </label>
                <input
                  type="password"
                  value={securityCode}
                  onChange={(e) => setSecurityCode(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 font-mono text-center text-lg"
                  placeholder="Enter master security code"
                  autoFocus
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && securityCode.trim() && pendingAction) {
                      pendingAction(securityCode);
                    }
                  }}
                />
              </div>
              
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={closeSecurityModal}
                  className="flex-1 px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (pendingAction && securityCode.trim()) {
                      pendingAction(securityCode);
                    }
                  }}
                  disabled={!securityCode.trim()}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Shield size={16} />
                  Verify & Proceed
                </button>
              </div>
              
              <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                <p className="text-[10px] text-gray-400 text-center">
                  ⚠️ This is a high-security operation. The master security code should only be known to authorized personnel.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
};

export default Login;