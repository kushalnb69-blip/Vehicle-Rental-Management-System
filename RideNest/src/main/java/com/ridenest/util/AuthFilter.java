package com.ridenest.util;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.util.Set;

/**
 * Servlet Filter enforcing UTF-8 encoding, baseline security headers,
 * and server-side route protection for customer and admin pages.
 */
public class AuthFilter implements Filter {
    private static final Set<String> CUSTOMER_PAGES = Set.of(
            "/booking.html", "/my-bookings.html", "/profile.html"
    );

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse resp = (HttpServletResponse) response;

        req.setCharacterEncoding("UTF-8");
        resp.setHeader("X-Content-Type-Options", "nosniff");
        resp.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
        resp.setHeader("X-Frame-Options", "DENY");

        String contextPath = req.getContextPath();
        String uri = req.getRequestURI().substring(contextPath.length());

        HttpSession session = req.getSession(false);
        boolean isCustomer = session != null && session.getAttribute("userId") != null;
        boolean isAdmin = session != null && "ADMIN".equals(session.getAttribute("role"));

        // Block direct browser access to protected customer pages
        if (CUSTOMER_PAGES.contains(uri) && !isCustomer) {
            resp.sendRedirect(contextPath + "/login.html?next=" + uri.substring(1));
            return;
        }

        // Block direct browser access to admin dashboard unless authenticated as admin
        if ("/admin-dashboard.html".equals(uri) && !isAdmin) {
            resp.sendRedirect(contextPath + "/admin-login.html");
            return;
        }

        // Block unauthenticated API mutations against /api/admin/* (except /api/admin/login)
        if (uri.startsWith("/api/admin") && !"/api/admin/login".equals(uri) && !isAdmin) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Admin authentication required.");
            return;
        }

        chain.doFilter(request, response);
    }
}
