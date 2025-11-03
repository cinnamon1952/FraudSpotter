import { Shield, Brain, Zap, Lock, TrendingUp, Users, AlertTriangle, FileText } from 'lucide-react';
import { Card, CardContent } from './ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';

export default function AboutPage() {
  const features = [
    {
      icon: Brain,
      title: 'Rule-Based Detection',
      description: 'Advanced anomaly detection using multiple rule-based algorithms to identify suspicious patterns'
    },
    {
      icon: Zap,
      title: 'Real-Time Analysis',
      description: 'Instant transaction analysis and anomaly flagging occur'
    },
    {
      icon: Shield,
      title: 'Security & Privacy',
      description: 'Enterprise-grade security with end-to-end encryption for all transaction data'
    },
    {
      icon: FileText,
      title: 'Detailed Reports',
      description: 'Comprehensive reporting with interactive graphs and detailed insights'
    }
  ];

  const faqs = [
    {
      question: 'What is FraudSpotter?',
      answer: 'FraudSpotter is a demo fraud detection platform that helps identify unusual financial transactions using synthetic data. It analyzes patterns like unusual hours, high amounts, rapid frequency, and foreign vendors to flag potential fraud.'
    },
    {
      question: 'How does the anomaly detection work?',
      answer: 'Our system uses rule-based detection algorithms that analyze multiple factors, time of day, frequency, location, vendor type, and historical patterns. Each transaction receives an anomaly score, and those exceeding certain thresholds are flagged for review.'
    },
    {
      question: 'What types of anomalies can it detect?',
      answer: 'FraudSpotter can detect various anomaly types including: unusual transaction hours (late night), high amount transactions, rapid transaction frequency, foreign vendors, velocity anomalies, unusual locations, duplicate transactions, and suspicious patterns.'
    },
    {
      question: 'Is this a production-ready system?',
      answer: 'This is a demo platform designed to showcase fraud detection capabilities. For production use, you would need to integrate with real banking systems, implement proper authentication, comply with financial regulations, and add additional security measures.'
    },
    {
      question: 'What technologies power FraudSpotter?',
      answer: 'FraudSpotter is built with React and Vite, using Recharts for visualizations and Tailwind CSS for styling. The backend architecture uses Node.js/Express with MongoDB for data storage and JWT authentication.'
    },
    {
      question: 'Can I export the data?',
      answer: 'Yes! You can export transaction data and anomaly reports in both CSV and PDF formats. Use the Transactions page to export raw data or the Reports page to generate comprehensive analytical reports.'
    }
  ];

  return (
    <div className="p-6 space-y-8">
      <div className="text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl mb-6">
          <Shield className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-4xl text-white mb-4">About FraudSpotter</h1>
        <p className="text-xl text-slate-400">
          A secure demo platform for financial anomaly detection and fraud prevention
        </p>
      </div>

      {/* Mission */}
      <Card className="bg-slate-900/50 backdrop-blur border-slate-800 max-w-4xl mx-auto">
        <CardContent className="p-8">
          <h2 className="text-2xl text-white mb-4">Our Mission</h2>
          <p className="text-slate-300 leading-relaxed mb-4">
            FraudSpotter is designed to demonstrate advanced fraud detection capabilities using synthetic transaction data. 
            Our platform helps organizations understand how anomaly detection works in financial systems, providing insights 
            into suspicious patterns and behaviors.
          </p>
          <p className="text-slate-300 leading-relaxed">
            By simulating real-world transaction scenarios, we showcase how machine learning and rule-based algorithms 
            can work together to identify potential fraud before it impacts your business.
          </p>
        </CardContent>
      </Card>

      {/* Features Grid */}
      <div className="max-w-6xl mx-auto">
        <h2 className="text-2xl text-white mb-6 text-center">Key Features</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Card key={index} className="bg-slate-900/50 backdrop-blur border-slate-800 hover:border-blue-500/50 transition-colors">
                <CardContent className="p-6">
                  <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6 text-blue-400" />
                  </div>
                  <h3 className="text-white mb-2">{feature.title}</h3>
                  <p className="text-slate-400 text-sm">{feature.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Detection Logic */}
      <Card className="bg-slate-900/50 backdrop-blur border-slate-800 max-w-4xl mx-auto">
        <CardContent className="p-8">
          <h2 className="text-2xl text-white mb-4">How Anomaly Detection Works</h2>
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-400">
                1
              </div>
              <div>
                <h3 className="text-white mb-1">Data Collection</h3>
                <p className="text-slate-400 text-sm">
                  Transaction data is collected in real-time, including amount, vendor, time, location, and category.
                </p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-400">
                2
              </div>
              <div>
                <h3 className="text-white mb-1">Pattern Analysis</h3>
                <p className="text-slate-400 text-sm">
                  Multiple algorithms analyze the transaction against historical patterns and known fraud indicators.
                </p>
              </div>
            </div>
            
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-400">
                3
              </div>
              <div>
                <h3 className="text-white mb-1">Anomaly Scoring</h3>
                <p className="text-slate-400 text-sm">
                  Each transaction receives an anomaly score based on deviation from normal patterns. Scores above 60% are flagged.
                </p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-400">
                4
              </div>
              <div>
                <h3 className="text-white mb-1">Alert & Review</h3>
                <p className="text-slate-400 text-sm">
                  Suspicious transactions are flagged for manual review, allowing analysts to confirm or dismiss alerts.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* FAQs */}
      <div className="max-w-4xl mx-auto">
        <h2 className="text-2xl text-white mb-6 text-center">Frequently Asked Questions</h2>
        <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
          <CardContent className="p-6">
            <Accordion type="single" collapsible className="space-y-2">
              {faqs.map((faq, index) => (
                <AccordionItem key={index} value={`item-${index}`} className="border-slate-700">
                  <AccordionTrigger className="text-slate-200 hover:text-white">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-slate-400">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </div>

      {/* Contact */}
      <Card className="bg-gradient-to-r from-blue-600/10 to-purple-600/10 border-blue-500/20 max-w-4xl mx-auto">
        <CardContent className="p-8 text-center">
          <Users className="w-12 h-12 text-blue-400 mx-auto mb-4" />
          <h2 className="text-2xl text-white mb-2">Need Help?</h2>
          <p className="text-slate-300 mb-4">
            Our support team is here to assist you with any questions about FraudSpotter
          </p>
          <div className="flex justify-center gap-4">
            <button className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
              Contact Support
            </button>
            <button className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors">
              View Documentation
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
