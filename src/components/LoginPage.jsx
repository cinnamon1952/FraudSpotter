import { Shield, ArrowLeft, AlertCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { authAPI, userUtils } from '../utils/api';
import { toast } from 'sonner';

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required').min(8, 'Password must be at least 8 characters'),
  rememberMe: z.boolean().optional(),
});

export default function LoginPage({ onLogin, onNavigate }) {
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState(null);
  const { register, handleSubmit, formState: { errors }, setError } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    }
  });

  useEffect(() => {
    let cancelled = false;
    authAPI.health()
      .then(() => {
        if (!cancelled) {
          setServerError(null);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setServerError(error.normalizedMessage || 'Unable to reach the FraudSpotter API. Please make sure the server is running.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      const response = await authAPI.login({
        email: data.email,
        password: data.password,
      });

      if (response.success) {
        // Save token and user data to localStorage
        userUtils.saveUserData(response.token, response.user);
        
        toast.success('Login successful!');
        onLogin();
      } else {
        toast.error(response.message || 'Login failed');
      }
    } catch (error) {
      const errorMessage = error.normalizedMessage || 'An error occurred during login';
      toast.error(errorMessage);
      if (error.response?.status === 401) {
        setError('password', {
          type: 'manual',
          message: 'Invalid email or password'
        });
      }
      if (!serverError) {
        setServerError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-8">
      <div className="w-full max-w-md">
        <button
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-2 text-slate-400 hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </button>

        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
            <Shield className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl text-white">FraudSpotter</h1>
            <p className="text-slate-400 text-sm">Anomaly Detector</p>
          </div>
        </div>

        <div className="mb-8">
          <h2 className="text-3xl text-white mb-2">Welcome back</h2>
          <p className="text-slate-400">Enter your credentials to access your account</p>
        </div>

        {serverError && (
          <div className="mb-6 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4" />
              <span>{serverError}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <Label htmlFor="email" className="text-slate-200">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="john@example.com"
              {...register('email')}
              className={`mt-2 bg-slate-800 border-slate-700 text-slate-200 placeholder-slate-500 ${
                errors.email ? 'border-red-500 focus-visible:ring-red-500' : ''
              }`}
            />
            {errors.email && (
              <div className="flex items-center gap-1 mt-2 text-red-400 text-sm">
                <AlertCircle className="w-4 h-4" />
                <span>{errors.email.message}</span>
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="password" className="text-slate-200">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              {...register('password')}
              className={`mt-2 bg-slate-800 border-slate-700 text-slate-200 placeholder-slate-500 ${
                errors.password ? 'border-red-500 focus-visible:ring-red-500' : ''
              }`}
            />
            {errors.password && (
              <div className="flex items-center gap-1 mt-2 text-red-400 text-sm">
                <AlertCircle className="w-4 h-4" />
                <span>{errors.password.message}</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-slate-400 text-sm cursor-pointer">
              <input 
                type="checkbox" 
                {...register('rememberMe')}
                className="rounded border-slate-600" 
              />
              Remember me
            </label>
            <button type="button" className="text-blue-400 hover:text-blue-300 text-sm">
              Forgot password?
            </button>
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            size="lg"
          >
            {isLoading ? 'Signing In...' : 'Sign In'}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-slate-400">
            Don't have an account?{' '}
            <button
              onClick={() => onNavigate('signup')}
              className="text-blue-400 hover:text-blue-300"
            >
              Sign up
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
