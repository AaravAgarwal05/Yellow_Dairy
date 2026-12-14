import { Link } from "react-router-dom";
import { BookOpen, Mail, MapPin, Phone } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-charcoal text-gray-300 border-t border-white/10 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary text-charcoal flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </div>
              <span className="text-lg font-extrabold text-white">
                Yellow <span className="text-primary">Diary</span>
              </span>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed">
              Find Trusted Local Services Near You. A modern digital local-service directory connecting citizens across Madhya Pradesh with skilled professionals.
            </p>
          </div>

          {/* Popular Services */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Popular Services
            </h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <Link to="/explore?q=Electrician" className="hover:text-primary transition">
                  Electricians
                </Link>
              </li>
              <li>
                <Link to="/explore?q=Plumber" className="hover:text-primary transition">
                  Plumbers
                </Link>
              </li>
              <li>
                <Link to="/explore?q=AC+Repair" className="hover:text-primary transition">
                  AC Repair Technicians
                </Link>
              </li>
              <li>
                <Link to="/explore?q=Carpenter" className="hover:text-primary transition">
                  Carpenters
                </Link>
              </li>
              <li>
                <Link to="/explore?q=RO+Repair" className="hover:text-primary transition">
                  RO Water Purifier Repair
                </Link>
              </li>
            </ul>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Quick Links
            </h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <Link to="/" className="hover:text-primary transition">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/explore" className="hover:text-primary transition">
                  Explore Services
                </Link>
              </li>
              <li>
                <Link to="/register?role=PROVIDER" className="hover:text-primary transition">
                  Become a Provider
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-primary transition">
                  Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-primary transition">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Contact
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>MP Nagar Zone-II, Bhopal, Madhya Pradesh 462011</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-primary shrink-0" />
                <span>+91 755 000 0000 (Demo)</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-primary shrink-0" />
                <span>support@yellowdiary.local</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <p>© {new Date().getFullYear()} Yellow Diary. All rights reserved.</p>
          <p>Demo directory for Madhya Pradesh local services.</p>
        </div>
      </div>
    </footer>
  );
}
