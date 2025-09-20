import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';

const LanguageSwitcher = ({ className = '' }) => {
  const { i18n } = useTranslation();
  const { changeLanguage } = useAuth();

  const languageOptions = [
    { value: 'en', label: 'English', native: 'English' },
    { value: 'hi', label: 'Hindi', native: 'हिन्दी' },
    { value: 'mr', label: 'Marathi', native: 'मराठी' },
    { value: 'bn', label: 'Bengali', native: 'বাংলা' },
    { value: 'te', label: 'Telugu', native: 'తెలుగు' },
    { value: 'ta', label: 'Tamil', native: 'தமிழ்' },
    { value: 'gu', label: 'Gujarati', native: 'ગુજરાતી' },
    { value: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
    { value: 'ml', label: 'Malayalam', native: 'മലയാളം' },
    { value: 'pa', label: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
    { value: 'or', label: 'Odia', native: 'ଓଡ଼ିଆ' },
    { value: 'as', label: 'Assamese', native: 'অসমীয়া' },
    { value: 'ur', label: 'Urdu', native: 'اردو' },
    { value: 'sa', label: 'Sanskrit', native: 'संस्कृतम्' },
    { value: 'ne', label: 'Nepali', native: 'नेपाली' },
    { value: 'si', label: 'Sinhala', native: 'සිංහල' },
    { value: 'my', label: 'Myanmar', native: 'မြန်မာ' }
  ];

  const handleLanguageChange = (e) => {
    const selectedLanguage = e.target.value;
    changeLanguage(selectedLanguage);
  };

  return (
    <div className={`relative ${className}`}>
      <select
        value={i18n.language}
        onChange={handleLanguageChange}
        className="appearance-none bg-white border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
      >
        {languageOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.native}
          </option>
        ))}
      </select>
      <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  );
};

export default LanguageSwitcher;