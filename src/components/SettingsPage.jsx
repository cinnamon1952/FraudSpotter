import { useEffect, useMemo, useState } from 'react';
import { User, Lock, Bell, Palette } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Switch } from './ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { preferencesAPI } from '../utils/api';
import { toast } from 'sonner';

export default function SettingsPage({ user, preferences, onPreferencesUpdate }) {
  const [profileData, setProfileData] = useState({
    name: user?.name || 'Fraud Analyst',
    email: user?.email || '',
    company: 'FraudSpotter Inc.',
  });

  const [notificationSettings, setNotificationSettings] = useState({
    emailAlerts: preferences?.notificationSettings?.emailAlerts ?? true,
    pushNotifications: preferences?.notificationSettings?.pushNotifications ?? true,
    weeklyReports: preferences?.notificationSettings?.weeklyReports ?? false,
    highSeverityOnly: preferences?.notificationSettings?.highSeverityOnly ?? true,
  });

  const [theme, setTheme] = useState(preferences?.theme || 'dark');
  const [isUpdatingPreferences, setIsUpdatingPreferences] = useState(false);

  useEffect(() => {
    if (preferences) {
      setNotificationSettings({
        emailAlerts: preferences.notificationSettings?.emailAlerts ?? true,
        pushNotifications: preferences.notificationSettings?.pushNotifications ?? true,
        weeklyReports: preferences.notificationSettings?.weeklyReports ?? false,
        highSeverityOnly: preferences.notificationSettings?.highSeverityOnly ?? true,
      });
      setTheme(preferences.theme || 'dark');
    }
  }, [preferences]);

  const handleProfileChange = (e) => {
    setProfileData({ ...profileData, [e.target.name]: e.target.value });
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    alert('Profile updated successfully!');
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    toast.info('Password change flow is not connected to the backend yet.');
  };

  const updatePreferences = async (changes) => {
    setIsUpdatingPreferences(true);
    try {
      const response = await preferencesAPI.update(changes);
      if (response.success) {
        toast.success('Preferences updated');
        onPreferencesUpdate?.(response.data);
      }
    } catch (error) {
      console.error('Failed to update preferences', error);
      toast.error(error.normalizedMessage || 'Unable to update preferences');
    } finally {
      setIsUpdatingPreferences(false);
    }
  };

  const handleThemeChange = (value) => {
    setTheme(value);
    updatePreferences({ theme: value });
  };

  const handleNotificationToggle = (key, value) => {
    const updated = { ...notificationSettings, [key]: value };
    setNotificationSettings(updated);
    updatePreferences({ notificationSettings: { [key]: value } });
  };

  const themeOptions = useMemo(
    () => [
      { id: 'dark', label: 'Dark', previewClass: 'bg-slate-900' },
      { id: 'light', label: 'Light', previewClass: 'bg-white' },
      { id: 'auto', label: 'Auto', previewClass: 'bg-gradient-to-r from-slate-900 to-white' },
    ],
    [],
  );

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl text-foreground mb-2">Settings</h1>
        <p className="text-slate-400">Manage your account settings and preferences</p>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="bg-slate-800 border border-slate-700">
          <TabsTrigger value="profile" className="data-[state=active]:bg-slate-700">
            <User className="w-4 h-4 mr-2" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="security" className="data-[state=active]:bg-slate-700">
            <Lock className="w-4 h-4 mr-2" />
            Security
          </TabsTrigger>
          <TabsTrigger value="notifications" className="data-[state=active]:bg-slate-700">
            <Bell className="w-4 h-4 mr-2" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="preferences" className="data-[state=active]:bg-slate-700">
            <Palette className="w-4 h-4 mr-2" />
            Preferences
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
            <CardHeader>
          <CardTitle className="text-foreground">Profile Information</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="name" className="text-slate-200">Full Name</Label>
                    <Input
                      id="name"
                      name="name"
                      value={profileData.name}
                      onChange={handleProfileChange}
                      className="mt-2 bg-slate-800 border-slate-700 text-slate-200"
                    />
                  </div>
                  <div>
                    <Label htmlFor="email" className="text-slate-200">Email Address</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={profileData.email}
                      onChange={handleProfileChange}
                      className="mt-2 bg-slate-800 border-slate-700 text-slate-200"
                    />
                  </div>
                  <div>
                    <Label htmlFor="company" className="text-slate-200">Company</Label>
                    <Input
                      id="company"
                      name="company"
                      value={profileData.company}
                      onChange={handleProfileChange}
                      className="mt-2 bg-slate-800 border-slate-700 text-slate-200"
                    />
                  </div>
                  <div>
                    <Label htmlFor="role" className="text-slate-200">Role</Label>
                    <Input
                      id="role"
                      value="Administrator"
                      disabled
                      className="mt-2 bg-slate-800 border-slate-700 text-slate-400"
                    />
                  </div>
                </div>
                <Button type="submit" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                  Save Changes
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <div className="space-y-6">
            <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
              <CardHeader>
                <CardTitle className="text-foreground">Change Password</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleChangePassword} className="space-y-6">
                  <div>
                    <Label htmlFor="currentPassword" className="text-slate-200">Current Password</Label>
                    <Input
                      id="currentPassword"
                      type="password"
                      className="mt-2 bg-slate-800 border-slate-700 text-slate-200"
                    />
                  </div>
                  <div>
                    <Label htmlFor="newPassword" className="text-slate-200">New Password</Label>
                    <Input
                      id="newPassword"
                      type="password"
                      className="mt-2 bg-slate-800 border-slate-700 text-slate-200"
                    />
                  </div>
                  <div>
                    <Label htmlFor="confirmPassword" className="text-slate-200">Confirm New Password</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      className="mt-2 bg-slate-800 border-slate-700 text-slate-200"
                    />
                  </div>
                  <Button type="submit" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                    Update Password
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
              <CardHeader>
                <CardTitle className="text-foreground">Two-Factor Authentication</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-200 mb-1">Enable 2FA for added security</p>
                    <p className="text-slate-400 text-sm">Protect your account with an additional verification step</p>
                  </div>
                  <Switch />
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="notifications">
          <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
            <CardHeader>
              <CardTitle className="text-foreground">Notification Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-200 mb-1">Email Alerts</p>
                  <p className="text-slate-400 text-sm">Receive email notifications for anomalies</p>
                </div>
                <Switch
                  checked={notificationSettings.emailAlerts}
                  disabled={isUpdatingPreferences}
                  onCheckedChange={(checked) => handleNotificationToggle('emailAlerts', checked)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-200 mb-1">Push Notifications</p>
                  <p className="text-slate-400 text-sm">Receive browser push notifications</p>
                </div>
                <Switch
                  checked={notificationSettings.pushNotifications}
                  disabled={isUpdatingPreferences}
                  onCheckedChange={(checked) => handleNotificationToggle('pushNotifications', checked)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-200 mb-1">Weekly Reports</p>
                  <p className="text-slate-400 text-sm">Get weekly summary reports via email</p>
                </div>
                <Switch
                  checked={notificationSettings.weeklyReports}
                  disabled={isUpdatingPreferences}
                  onCheckedChange={(checked) => handleNotificationToggle('weeklyReports', checked)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-200 mb-1">High Severity Only</p>
                  <p className="text-slate-400 text-sm">Only notify for high severity anomalies</p>
                </div>
                <Switch
                  checked={notificationSettings.highSeverityOnly}
                  disabled={isUpdatingPreferences}
                  onCheckedChange={(checked) => handleNotificationToggle('highSeverityOnly', checked)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preferences">
          <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
            <CardHeader>
              <CardTitle className="text-foreground">Appearance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label className="text-slate-200 mb-3 block">Theme</Label>
                <div className="grid grid-cols-3 gap-4">
                  {themeOptions.map((option) => (
                    <button
                      key={option.id}
                      onClick={() => handleThemeChange(option.id)}
                      disabled={isUpdatingPreferences}
                      className={`p-4 rounded-lg border-2 transition-colors ${
                        theme === option.id ? 'border-blue-500 bg-slate-800' : 'border-slate-700 bg-slate-800/50'
                      }`}
                    >
                      <div className={`w-full h-20 ${option.previewClass} rounded mb-2`}></div>
                      <p className="text-slate-200 text-sm">{option.label}</p>
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
