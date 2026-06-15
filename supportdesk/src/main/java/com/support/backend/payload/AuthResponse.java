package com.support.backend.payload;

public class AuthResponse {
    public Long   id;
    public String name;
    public String username;
    public String email;
    public String role;
    public String token;

    public AuthResponse(Long id, String name, String username,
                        String email, String role, String token) {
        this.id       = id;
        this.name     = name;
        this.username = username;
        this.email    = email;
        this.role     = role;
        this.token    = token;
    }
}