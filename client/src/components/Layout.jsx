import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { notificationsAPI } from "../api";
import { Avatar, C } from "./UI";

const NAV = {
  student: [
    { path: "/dashboard", label: "Dashboard", icon: "🏠" },
    { path: "/projects", label: "My Projects", icon: "💻" },
    { path: "/certificates", label: "Certificates", icon: "🏅" },
    { path: "/profile", label: "Public Profile", icon: "👤" },
    { path: "/notifications", label: "Notifications", icon: "🔔" },
    
  ],
  faculty_verifier: [
    { path: "/dashboard", label: "Dashboard", icon: "🏠" },
    { path: "/queue", label: "Verification Queue", icon: "📋" },
    { path: "/certificates", label: "Certificates", icon: "🏅" },
    { path: "/search", label: "Student Search", icon: "🔍" },
    { path: "/notifications", label: "Notifications", icon: "🔔" },
    { path: "/audit", label: "Audit Log", icon: "📜" },
  ],
  recruiter: [
    { path: "/dashboard", label: "Dashboard", icon: "🏠" },
    { path: "/search", label: "Student Search", icon: "🔍" },
    { path: "/reports", label: "Reports", icon: "📊" },
    { path: "/notifications", label: "Notifications", icon: "🔔" },
  ],
  portfolio_admin: [
    { path: "/dashboard", label: "Dashboard", icon: "🏠" },
    { path: "/users", label: "Users", icon: "👥" },
    { path: "/queue", label: "Verifications", icon: "📋" },
    { path: "/certificates", label: "Certificates", icon: "🏅" },
    { path: "/search", label: "Search", icon: "🔍" },
    { path: "/audit", label: "Audit Log", icon: "📜" },
    { path: "/analytics", label: "Analytics", icon: "📈" },
    { path: "/notifications", label: "Notifications", icon: "🔔" },
   
    
  ],
};

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) return;
    notificationsAPI.list({ limit: 1 })
      .then(res => setUnread(res.data?.unreadCount || 0))
      .catch(() => {});
    const interval = setInterval(() => {
      notificationsAPI.list({ limit: 1 })
        .then(res => setUnread(res.data?.unreadCount || 0))
        .catch(() => {});
    }, 30000);
    return () => clearInterval(interval);
  }, [user]);

  if (!user) return null;
  const navItems = NAV[user.role] || [];
  const roleLabels = { student: "Student", faculty_verifier: "Faculty Verifier", recruiter: "Recruiter", portfolio_admin: "Admin" };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: C.offWhite }}>
      {/* Sidebar */}
      <div style={{ width: 220, minHeight: "100vh", background: C.navy, display: "flex", flexDirection: "column", padding: "20px 0", flexShrink: 0, position: "sticky", top: 0, height: "100vh", overflowY: "auto" }}>
        <div style={{ padding: "0 16px 20px", borderBottom: `1px solid ${C.navyLight}`, marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: C.accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>🎓</div>
            <div><p style={{ margin: 0, color: C.white, fontWeight: 800, fontSize: 15 }}>SPVS</p><p style={{ margin: 0, color: C.slateLight, fontSize: 10 }}>Portfolio Verification</p></div>
          </div>
        </div>
        <div style={{ flex: 1, padding: "0 10px" }}>
          {navItems.map(item => {
            const isActive = location.pathname === item.path;
            return (
              <button key={item.path} onClick={() => navigate(item.path)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 10px", borderRadius: 8, border: "none", cursor: "pointer", marginBottom: 2, background: isActive ? C.accentDark : "transparent", color: isActive ? C.white : C.slateLight, fontSize: 14, fontWeight: isActive ? 600 : 400, textAlign: "left", transition: "all 0.15s" }}>
                <span>{item.icon}</span>
                <span>{item.label}</span>
                {item.path === "/notifications" && unread > 0 && (
                  <span style={{ marginLeft: "auto", background: C.red, color: C.white, borderRadius: 10, fontSize: 11, fontWeight: 700, padding: "1px 7px" }}>{unread}</span>
                )}
              </button>
            );
          })}
        </div>
        <div style={{ padding: "16px", borderTop: `1px solid ${C.navyLight}`, marginTop: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <Avatar name={user.name} size={34} role={user.role} />
            <div style={{ flex: 1, overflow: "hidden" }}>
              <p style={{ margin: 0, color: C.white, fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.name}</p>
              <p style={{ margin: 0, color: C.slateLight, fontSize: 11 }}>{roleLabels[user.role]}</p>
            </div>
          </div>
          <button onClick={() => { logout(); navigate("/login"); }} style={{ width: "100%", background: "transparent", border: `1px solid ${C.navyLight}`, borderRadius: 6, padding: "6px", fontSize: 12, color: C.slateLight, cursor: "pointer" }}>Sign Out</button>
        </div>
      </div>

      {/* Main content */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Top bar */}
        <div style={{ background: C.white, borderBottom: `1px solid ${C.slateXL}`, padding: "12px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, zIndex: 100 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, color: C.slateLight }}>SPVS</span>
            <span style={{ color: C.slateLight }}>/</span>
            <span style={{ fontSize: 14, fontWeight: 600, color: C.navy, textTransform: "capitalize" }}>{location.pathname.replace("/", "").replace(/-/g, " ") || "Dashboard"}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <button onClick={() => navigate("/notifications")} style={{ background: "none", border: "none", cursor: "pointer", position: "relative", fontSize: 18, lineHeight: 1 }}>
              🔔{unread > 0 && <span style={{ position: "absolute", top: -4, right: -4, background: C.red, color: C.white, borderRadius: "50%", width: 16, height: 16, fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{unread}</span>}
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Avatar name={user.name} size={28} role={user.role} />
              <span style={{ fontSize: 13, fontWeight: 600, color: C.navy }}>{user.name.split(" ")[0]}</span>
            </div>
          </div>
        </div>
        <div style={{ flex: 1, overflow: "auto", padding: "24px 28px" }}>
          {children}
        </div>
      </div>
    </div>
  );
}
