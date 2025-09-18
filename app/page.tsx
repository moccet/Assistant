'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Mail, Clock, Shield, Zap, CheckCircle, Star,
  ArrowRight, Menu, X, Sparkles, Users, Globe
} from 'lucide-react';
import Link from 'next/link';

export default function LandingPage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        scrolled ? 'bg-white backdrop-blur-md shadow-lg' : 'bg-white/90 backdrop-blur-sm'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link href="/" className="flex items-center space-x-2">
                <Mail className="w-8 h-8 text-blue-600" />
                <span className="font-bold text-xl text-gray-900">AlMusaaId.AI</span>
              </Link>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-8">
              <Link href="/pricing" className="text-gray-700 hover:text-blue-600 font-medium transition">
                Pricing
              </Link>
              <Link href="/security" className="text-gray-700 hover:text-blue-600 font-medium transition">
                Security
              </Link>
              <Link href="/support" className="text-gray-700 hover:text-blue-600 font-medium transition">
                Support
              </Link>
              <Link href="/auth/login" className="text-gray-700 hover:text-blue-600 font-medium transition">
                Log in
              </Link>
              <Link
                href="/auth/signup"
                className="bg-blue-600 text-white px-6 py-2.5 rounded-full hover:bg-blue-700 font-medium transition shadow-md hover:shadow-lg"
              >
                Start free trial
              </Link>
            </div>

            {/* Mobile menu button */}
            <button
              className="md:hidden"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="md:hidden bg-white border-t"
          >
            <div className="px-4 py-4 space-y-3">
              <Link href="/pricing" className="block py-2 text-gray-700">Pricing</Link>
              <Link href="/security" className="block py-2 text-gray-700">Security</Link>
              <Link href="/support" className="block py-2 text-gray-700">Support</Link>
              <Link href="/auth/login" className="block py-2 text-gray-700">Log in</Link>
              <Link href="/auth/signup" className="block w-full bg-blue-600 text-white text-center py-2.5 rounded-full hover:bg-blue-700 transition font-medium">
                Start free trial
              </Link>
            </div>
          </motion.div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-indigo-50" />
        <div className="max-w-7xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6 tracking-tight">
              Get back <span className="text-blue-600 relative">
                one hour
                <svg className="absolute -bottom-2 left-0 w-full" height="8" viewBox="0 0 200 8" fill="none">
                  <path d="M2 6C50 2 150 2 198 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </span>
              <br />every day
            </h1>
            <p className="text-xl md:text-2xl text-gray-700 mb-8 max-w-3xl mx-auto leading-relaxed">
              Begin your day with <span className="font-semibold text-gray-900">emails neatly organized</span>,
              <span className="font-semibold text-gray-900"> replies crafted to match your tone</span> and crisp
              <span className="font-semibold text-gray-900"> notes from every meeting</span>
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Link
                href="/auth/signup"
                className="bg-blue-600 text-white px-8 py-4 rounded-full text-lg font-semibold hover:bg-blue-700 transition-all transform hover:scale-105 flex items-center justify-center shadow-xl hover:shadow-2xl"
              >
                Start free trial
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
              <Link
                href="/demo"
                className="bg-white text-gray-900 px-8 py-4 rounded-full text-lg font-semibold border-2 border-gray-300 hover:border-blue-600 hover:text-blue-600 transition-all flex items-center justify-center shadow-md hover:shadow-lg"
              >
                Speak to sales
              </Link>
            </div>

            {/* Integration logos */}
            <div className="flex items-center justify-center space-x-12 mt-8">
              <div className="flex items-center space-x-2 text-gray-500">
                <Mail className="w-6 h-6" />
                <span className="font-medium">Gmail</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-500">
                <Mail className="w-6 h-6" />
                <span className="font-medium">Outlook</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-gradient-to-br from-blue-50 to-blue-100 p-8 rounded-3xl border border-blue-200 shadow-lg hover:shadow-xl transition-shadow"
            >
              <div className="bg-blue-600 w-14 h-14 rounded-2xl flex items-center justify-center mb-6 shadow-md">
                <Mail className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-2xl font-bold mb-4 text-gray-900">We sort your emails</h3>
              <p className="text-gray-700 mb-6 leading-relaxed">
                AI automatically categorizes your inbox into actionable groups -
                emails that need replies, FYIs, newsletters, and more.
              </p>
              <ul className="space-y-3">
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700 font-medium">Smart categorization</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700 font-medium">Priority detection</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700 font-medium">Spam filtering</span>
                </li>
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-gradient-to-br from-purple-50 to-purple-100 p-8 rounded-3xl border border-purple-200 shadow-lg hover:shadow-xl transition-shadow"
            >
              <div className="bg-purple-600 w-14 h-14 rounded-2xl flex items-center justify-center mb-6 shadow-md">
                <Sparkles className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-2xl font-bold mb-4 text-gray-900">We draft your responses</h3>
              <p className="text-gray-700 mb-6 leading-relaxed">
                AI learns your writing style and generates perfect email responses
                that sound exactly like you.
              </p>
              <ul className="space-y-3">
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-purple-600 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700 font-medium">Matches your tone</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-purple-600 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700 font-medium">Context aware</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-purple-600 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700 font-medium">One-click sending</span>
                </li>
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-gradient-to-br from-green-50 to-green-100 p-8 rounded-3xl border border-green-200 shadow-lg hover:shadow-xl transition-shadow"
            >
              <div className="bg-green-600 w-14 h-14 rounded-2xl flex items-center justify-center mb-6 shadow-md">
                <Users className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-2xl font-bold mb-4 text-gray-900">We follow up after meetings</h3>
              <p className="text-gray-700 mb-6 leading-relaxed">
                Automatically generate meeting notes and action items, then draft
                follow-up emails to all participants.
              </p>
              <ul className="space-y-3">
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-green-600 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700 font-medium">Meeting summaries</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-green-600 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700 font-medium">Action items</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-green-600 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700 font-medium">Auto follow-ups</span>
                </li>
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 px-4 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div className="transform hover:scale-105 transition-transform">
              <div className="text-5xl font-bold text-blue-600 mb-2">60min</div>
              <div className="text-gray-700 font-semibold">Saved daily</div>
            </div>
            <div className="transform hover:scale-105 transition-transform">
              <div className="text-5xl font-bold text-blue-600 mb-2">10k+</div>
              <div className="text-gray-700 font-semibold">Happy users</div>
            </div>
            <div className="transform hover:scale-105 transition-transform">
              <div className="text-5xl font-bold text-blue-600 mb-2">99.9%</div>
              <div className="text-gray-700 font-semibold">Uptime</div>
            </div>
            <div className="transform hover:scale-105 transition-transform">
              <div className="text-5xl font-bold text-blue-600 mb-2">256-bit</div>
              <div className="text-gray-700 font-semibold">Encryption</div>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-12 text-gray-900">Trusted by teams at</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 items-center">
            <div className="text-2xl font-bold text-gray-500 hover:text-gray-700 transition-colors">AT&T</div>
            <div className="text-2xl font-bold text-gray-500 hover:text-gray-700 transition-colors">SoundCloud</div>
            <div className="text-2xl font-bold text-gray-500 hover:text-gray-700 transition-colors">Starbucks</div>
            <div className="text-2xl font-bold text-gray-500 hover:text-gray-700 transition-colors">Harvard</div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 px-4 bg-gray-50" id="pricing">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold mb-4">Simple, transparent pricing</h2>
            <p className="text-xl text-gray-600">Start with a 7-day free trial. No credit card required.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              className="bg-white p-8 rounded-3xl border-2 border-gray-200"
            >
              <h3 className="text-2xl font-bold mb-2 text-gray-900">Starter</h3>
              <div className="text-4xl font-bold mb-4 text-gray-900">
                $22<span className="text-lg text-gray-600 font-normal">/month</span>
              </div>
              <p className="text-gray-700 mb-6 font-medium">Perfect for individuals</p>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                  <span>100 AI email drafts/month</span>
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                  <span>Email categorization</span>
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                  <span>Basic meeting notes</span>
                </li>
              </ul>
              <Link href="/auth/signup" className="block w-full bg-gray-100 text-gray-900 text-center py-3 rounded-full hover:bg-gray-200 transition font-semibold">
                Start free trial
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white p-8 rounded-3xl border-2 border-blue-600 relative shadow-xl"
            >
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-blue-600 text-white px-4 py-1 rounded-full text-sm font-medium">
                Most Popular
              </div>
              <h3 className="text-2xl font-bold mb-2 text-gray-900">Professional</h3>
              <div className="text-4xl font-bold mb-4 text-gray-900">
                $37<span className="text-lg text-gray-600 font-normal">/month</span>
              </div>
              <p className="text-gray-700 mb-6 font-medium">For power users</p>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                  <span>Unlimited AI drafts</span>
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                  <span>Advanced categorization</span>
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                  <span>Full meeting automation</span>
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                  <span>Priority support</span>
                </li>
              </ul>
              <Link href="/auth/signup" className="block w-full bg-blue-600 text-white text-center py-3 rounded-full hover:bg-blue-700 transition font-semibold shadow-lg hover:shadow-xl">
                Start free trial
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white p-8 rounded-3xl border-2 border-gray-200"
            >
              <h3 className="text-2xl font-bold mb-2 text-gray-900">Enterprise</h3>
              <div className="text-4xl font-bold mb-4 text-gray-900">
                Custom
              </div>
              <p className="text-gray-700 mb-6 font-medium">For large teams</p>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                  <span>Everything in Pro</span>
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                  <span>Custom AI training</span>
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                  <span>SSO & advanced security</span>
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                  <span>Dedicated support</span>
                </li>
              </ul>
              <Link href="/contact" className="block w-full bg-gray-100 text-gray-900 text-center py-3 rounded-full hover:bg-gray-200 transition font-semibold">
                Contact sales
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4 bg-gradient-to-br from-blue-50 to-indigo-50">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-5xl font-bold mb-6 text-gray-900">Ready to get your time back?</h2>
          <p className="text-2xl text-gray-700 mb-10 leading-relaxed">
            Join thousands of professionals who save an hour every day with AlMusaaId.AI
          </p>
          <Link
            href="/auth/signup"
            className="inline-flex items-center bg-blue-600 text-white px-10 py-5 rounded-full text-xl font-semibold hover:bg-blue-700 transition-all transform hover:scale-105 shadow-2xl hover:shadow-3xl"
          >
            Start your free 7-day trial
            <ArrowRight className="ml-3 w-6 h-6" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Mail className="w-8 h-8 text-blue-400" />
                <span className="font-bold text-xl">AlMusaaId.AI</span>
              </div>
              <p className="text-gray-400">
                AI-powered email assistant that saves you time every day.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link href="/features" className="hover:text-white transition">Features</Link></li>
                <li><Link href="/pricing" className="hover:text-white transition">Pricing</Link></li>
                <li><Link href="/integrations" className="hover:text-white transition">Integrations</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link href="/about" className="hover:text-white transition">About</Link></li>
                <li><Link href="/blog" className="hover:text-white transition">Blog</Link></li>
                <li><Link href="/careers" className="hover:text-white transition">Careers</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link href="/help" className="hover:text-white transition">Help Center</Link></li>
                <li><Link href="/contact" className="hover:text-white transition">Contact</Link></li>
                <li><Link href="/privacy" className="hover:text-white transition">Privacy</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-center text-gray-400">
            <p>&copy; 2024 AlMusaaId.AI. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
