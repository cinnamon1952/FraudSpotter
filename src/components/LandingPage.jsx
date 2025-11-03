import { Shield, Zap, FileBarChart, ArrowRight } from 'lucide-react';
import { Button } from './ui/button';

export default function LandingPage({ onNavigate }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Navigation */}
      <nav className="container mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-xl">FraudSpotter</span>
        </div>
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => onNavigate('login')} className="text-slate-300 hover:text-white">
            Login
          </Button>
          <Button
            onClick={() => onNavigate('signup')}
            className="rounded-full px-6 py-2 bg-gradient-to-r from-blue-500 to-indigo-500 text-sm font-medium text-white shadow-[0_10px_25px_-12px_rgba(59,130,246,0.65)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-16px_rgba(59,130,246,0.75)]"
          >
            Sign Up
          </Button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto px-6 py-32">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-block px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-400 text-sm mb-6">
            AI-Powered Fraud Detection
          </div>
          <h1 className="text-5xl lg:text-6xl text-white mb-6 leading-tight">
            FraudSpotter – Detect Transaction Anomalies Before They Happen
          </h1>
          <p className="text-xl text-slate-400 mb-8">
            A secure demo platform for financial anomaly detection. Simulate transactions, identify fraud patterns, and generate comprehensive reports with confidence.
          </p>
          <div className="flex gap-4 justify-center">
            <Button 
              onClick={() => onNavigate('signup')}
              size="lg"
              className="group inline-flex items-center gap-3 rounded-full px-12 py-4 text-lg font-medium text-white bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 shadow-[0_14px_50px_-18px_rgba(79,70,229,0.7)] border border-white/10 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_18px_55px_-18px_rgba(99,102,241,0.75)]"
            >
              Sign Up
              <ArrowRight className="h-5 w-5 text-white transition-transform group-hover:translate-x-1" />
            </Button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-6 py-20">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-8 hover:border-blue-500/50 transition-colors">
            <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center mb-4">
              <Zap className="w-6 h-6 text-blue-400" />
            </div>
            <h3 className="text-xl text-white mb-3">Simulate Transactions</h3>
            <p className="text-slate-400">
              Generate realistic financial transaction data with various patterns and behaviors for comprehensive testing.
            </p>
          </div>

          <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-8 hover:border-purple-500/50 transition-colors">
            <div className="w-12 h-12 bg-purple-500/10 rounded-lg flex items-center justify-center mb-4">
              <Shield className="w-6 h-6 text-purple-400" />
            </div>
            <h3 className="text-xl text-white mb-3">Detect Fraud</h3>
            <p className="text-slate-400">
              Advanced anomaly detection algorithms identify suspicious patterns including velocity, location, and amount anomalies.
            </p>
          </div>

          <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-8 hover:border-green-500/50 transition-colors">
            <div className="w-12 h-12 bg-green-500/10 rounded-lg flex items-center justify-center mb-4">
              <FileBarChart className="w-6 h-6 text-green-400" />
            </div>
            <h3 className="text-xl text-white mb-3">Generate Reports</h3>
            <p className="text-slate-400">
              Export detailed reports in PDF or CSV format with customizable filters and comprehensive analytics.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-6 py-12 border-t border-slate-800">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="text-slate-400">© 2025 FraudSpotter. All rights reserved.</span>
          </div>
          <div className="flex gap-6">
            <button className="text-slate-400 hover:text-white transition-colors">Privacy</button>
            <button className="text-slate-400 hover:text-white transition-colors">Terms</button>
            <button onClick={() => onNavigate('about')} className="text-slate-400 hover:text-white transition-colors">About</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
