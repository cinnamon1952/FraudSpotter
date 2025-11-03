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

const signupSchema = z.object({
  name: z.string().min(1, 'Full name is required').min(2, 'Name must be at least 2 characters'),
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
  password: z.string()
    .min(1, 'Password is required')
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  acceptTerms: z.boolean().refine(val => val === true, {
    message: 'You must accept the terms and conditions'
  }),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export default function SignupPage({ onSignup, onNavigate }) {
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState(null);
  const { register, handleSubmit, formState: { errors }, setError } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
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
      const response = await authAPI.signup({
        name: data.name,
        email: data.email,
        password: data.password,
      });

      if (response.success) {
        // Save token and user data to localStorage
        userUtils.saveUserData(response.token, response.user);
        
        toast.success('Account created successfully!');
        onSignup();
      } else {
        toast.error(response.message || 'Signup failed');
      }
    } catch (error) {
      const errorMessage = error.normalizedMessage || 'An error occurred during signup';
      toast.error(errorMessage);
      if (error.response?.data?.message?.includes('already exists')) {
        setError('email', {
          type: 'manual',
          message: 'Email already registered'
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
          <h2 className="text-3xl text-white mb-2">Create your account</h2>
          <p className="text-slate-400">Start detecting fraud in minutes</p>
        </div>

        {serverError && (
          <div className="mb-6 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4" />
              <span>{serverError}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <Label htmlFor="name" className="text-slate-200">Full Name</Label>
            <Input
              id="name"
              type="text"
              placeholder="John Doe"
              {...register('name')}
              className={`mt-2 bg-slate-800 border-slate-700 text-slate-200 placeholder-slate-500 ${
                errors.name ? 'border-red-500 focus-visible:ring-red-500' : ''
              }`}
            />
            {errors.name && (
              <div className="flex items-center gap-1 mt-2 text-red-400 text-sm">
                <AlertCircle className="w-4 h-4" />
                <span>{errors.name.message}</span>
              </div>
            )}
          </div>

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

          <div>
            <Label htmlFor="confirmPassword" className="text-slate-200">Confirm Password</Label>
            <Input
              id="confirmPassword"
              type="password"
              placeholder="••••••••"
              {...register('confirmPassword')}
              className={`mt-2 bg-slate-800 border-slate-700 text-slate-200 placeholder-slate-500 ${
                errors.confirmPassword ? 'border-red-500 focus-visible:ring-red-500' : ''
              }`}
            />
            {errors.confirmPassword && (
              <div className="flex items-center gap-1 mt-2 text-red-400 text-sm">
                <AlertCircle className="w-4 h-4" />
                <span>{errors.confirmPassword.message}</span>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-start gap-2">
              <input 
                type="checkbox" 
                {...register('acceptTerms')}
                className="mt-1 rounded border-slate-600" 
              />
              <p className="text-slate-400 text-sm">
                I agree to the{' '}
                <button type="button" className="text-blue-400 hover:text-blue-300">
                  Terms of Service
                </button>{' '}
                and{' '}
                <button type="button" className="text-blue-400 hover:text-blue-300">
                  Privacy Policy
                </button>
              </p>
            </div>
            {errors.acceptTerms && (
              <div className="flex items-center gap-1 mt-2 text-red-400 text-sm">
                <AlertCircle className="w-4 h-4" />
                <span>{errors.acceptTerms.message}</span>
              </div>
            )}
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            size="lg"
          >
            {isLoading ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-slate-400">
            Already have an account?{' '}
            <button
              onClick={() => onNavigate('login')}
              className="text-blue-400 hover:text-blue-300"
            >
              Log in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
