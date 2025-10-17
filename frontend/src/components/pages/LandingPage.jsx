import React from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Utensils, Bed, Star, Heart, Coffee } from "lucide-react";

const LandingPage = () => {
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();

  const sections = [
    {
      title: "Wisata",
      description:
        "Jelajahi destinasi menakjubkan dan ciptakan kenangan tak terlupakan bersama Ugul Ugul Adventure.",
      icon: MapPin,
      loginPath: "/loginwisata",
      gradient: "from-emerald-400 to-teal-500",
      bgGradient: "from-emerald-50 to-teal-50",
      hoverGradient: "from-emerald-500 to-teal-600",
      floatingIcons: [Star, Heart],
    },
    {
      title: "Restoran",
      description:
        "Nikmati cita rasa autentik dengan menu berkualitas premium dari chef terbaik kami.",
      icon: Utensils,
      loginPath: "/login/resto",
      gradient: "from-orange-400 to-red-500",
      bgGradient: "from-orange-50 to-red-50",
      hoverGradient: "from-orange-500 to-red-600",
      floatingIcons: [Coffee, Star],
    },
    {
      title: "Hotel",
      description:
        "Rasakan kenyamanan dan kemewahan di hotel berbintang dengan layanan eksklusif.",
      icon: Bed,
      loginPath: "/login/hotel",
      gradient: "from-purple-400 to-indigo-500",
      bgGradient: "from-purple-50 to-indigo-50",
      hoverGradient: "from-purple-500 to-indigo-600",
      floatingIcons: [Star, Heart],
    },
  ];

  const FloatingIcon = ({ Icon, delay, position }) => (
    <div
      className={`absolute ${position} opacity-20 animate-bounce`}
      style={{ animationDelay: `${delay}s`, animationDuration: '3s' }}
    >
      <Icon className="w-6 h-6 text-current" />
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 relative overflow-hidden">
      {/* Background Decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full opacity-50 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-pink-100 to-orange-100 rounded-full opacity-50 animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      {/* Header */}
      <header className="relative z-10 text-center py-16 px-4">
        <div className="animate-bounce">
          <h1 className="text-6xl font-black bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-4">
            UGUL UGUL
          </h1>
        </div>
        <p className="text-xl text-gray-600 font-medium max-w-2xl mx-auto animate-fade-in">
          Pengalaman Terbaik untuk Wisata, Kuliner & Penginapan
        </p>
        <div className="flex justify-center space-x-4 mt-6">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="w-2 h-2 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full animate-pulse"
              style={{ animationDelay: `${i * 0.2}s` }}
            ></div>
          ))}
        </div>
      </header>

      {/* Main Sections */}
      <main className="relative z-10">
        {sections.map((section, idx) => {
          const IconComponent = section.icon;
          const [FloatingIcon1, FloatingIcon2] = section.floatingIcons;
          
          return (
            <div key={idx} className="py-12 px-4 sm:px-6 lg:px-8">
              <div className="max-w-7xl mx-auto">
                <div className={`bg-gradient-to-br ${section.bgGradient} rounded-3xl p-8 shadow-2xl border border-white/50 backdrop-blur-sm transform hover:scale-105 transition-all duration-500 hover:shadow-3xl`}>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                    
                    {/* Content */}
                    <div className={`${idx % 2 !== 0 ? "lg:order-2" : ""} space-y-8`}>
                      <div className="relative">
                        <h2 className="text-5xl font-black text-gray-800 mb-4 animate-slide-in">
                          {section.title}
                        </h2>
                        <div className={`absolute -top-2 -left-2 w-16 h-16 bg-gradient-to-r ${section.gradient} rounded-2xl opacity-20 animate-spin`} style={{ animationDuration: '8s' }}></div>
                      </div>
                      
                      <p className="text-lg text-gray-700 leading-relaxed font-medium">
                        {section.description}
                      </p>
                      
                      <button
                        onClick={() => navigate(section.loginPath)}
                        className={`group relative inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r ${section.gradient} text-white font-bold rounded-2xl shadow-lg hover:shadow-2xl transform hover:scale-110 transition-all duration-300 overflow-hidden`}
                      >
                        <span className="relative z-10">Masuk Sekarang</span>
                        <div className={`absolute inset-0 bg-gradient-to-r ${section.hoverGradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}></div>
                        <div className="absolute -top-1 -right-1 w-6 h-6 bg-white/30 rounded-full animate-ping"></div>
                      </button>
                    </div>

                    {/* 3D Icon Section */}
                    <div className={`${idx % 2 !== 0 ? "lg:order-1" : ""} flex justify-center relative`}>
                      <div className="relative">
                        {/* Main 3D Icon Container */}
                        <div className={`relative w-72 h-72 bg-gradient-to-br ${section.gradient} rounded-3xl shadow-2xl transform rotate-6 hover:rotate-12 transition-all duration-500 hover:scale-110`}>
                          {/* Floating decorative icons */}
                          <FloatingIcon 
                            Icon={FloatingIcon1} 
                            delay={0} 
                            position="top-4 right-4"
                          />
                          <FloatingIcon 
                            Icon={FloatingIcon2} 
                            delay={1.5} 
                            position="bottom-6 left-4"
                          />
                          
                          {/* Main Icon */}
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-8 animate-pulse hover:animate-bounce">
                              <IconComponent className="w-24 h-24 text-white drop-shadow-lg" strokeWidth={1.5} />
                            </div>
                          </div>
                          
                          {/* Decorative elements */}
                          <div className="absolute top-8 left-8 w-4 h-4 bg-white/40 rounded-full animate-pulse"></div>
                          <div className="absolute bottom-12 right-8 w-6 h-6 bg-white/30 rounded-full animate-pulse" style={{ animationDelay: '0.5s' }}></div>
                          <div className="absolute top-1/2 left-4 w-3 h-3 bg-white/50 rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
                        </div>
                        
                        {/* Shadow */}
                        <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 w-48 h-12 bg-black/10 rounded-full blur-xl"></div>
                        
                        {/* Orbiting elements */}
                        <div className="absolute inset-0 animate-spin" style={{ animationDuration: '20s' }}>
                          <div className={`absolute -top-4 left-1/2 w-8 h-8 bg-gradient-to-r ${section.gradient} rounded-full opacity-60 animate-pulse`}></div>
                        </div>
                        <div className="absolute inset-0 animate-spin" style={{ animationDuration: '15s', animationDirection: 'reverse' }}>
                          <div className={`absolute -bottom-4 right-1/3 w-6 h-6 bg-gradient-to-r ${section.gradient} rounded-full opacity-40 animate-pulse`}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </main>

      {/* Footer */}
      <footer className="relative z-10 mt-16 bg-gradient-to-r from-gray-800 via-gray-900 to-black text-white">
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="text-center space-y-6">
            <div className="animate-bounce">
              <h3 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                UGUL UGUL
              </h3>
            </div>
            <p className="text-gray-300 text-lg">
              Melayani dengan sepenuh hati untuk pengalaman terbaik Anda
            </p>
            <div className="flex justify-center space-x-6">
              {[MapPin, Utensils, Bed].map((Icon, i) => (
                <div
                  key={i}
                  className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center animate-bounce hover:scale-110 transition-transform duration-300"
                  style={{ animationDelay: `${i * 0.2}s` }}
                >
                  <Icon className="w-6 h-6 text-white" />
                </div>
              ))}
            </div>
            <div className="border-t border-gray-700 pt-6">
              <p className="text-gray-400 text-sm">
                &copy; {currentYear} Sistem Ugul Ugul. Dibuat dengan ❤️ untuk pengalaman terbaik.
              </p>
            </div>
          </div>
        </div>
      </footer>

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes slideIn {
          from { opacity: 0; transform: translateX(-30px); }
          to { opacity: 1; transform: translateX(0); }
        }
        
        .animate-fade-in {
          animation: fadeIn 1s ease-out;
        }
        
        .animate-slide-in {
          animation: slideIn 0.8s ease-out;
        }
        
        .shadow-3xl {
          box-shadow: 0 35px 60px -12px rgba(0, 0, 0, 0.25);
        }
      `}</style>
    </div>
  );
};

export default LandingPage;