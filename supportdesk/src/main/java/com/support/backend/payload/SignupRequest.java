package com.support.backend.payload;

public class SignupRequest {
    private String name;
    private String email;
    private String username;
    private String password;
    private String role;

    public String getName()     { return name; }
    public String getEmail()    { return email; }
    public String getUsername() { return username; }
    public String getPassword() { return password; }
    public String getRole()     { return role; }

    public void setName(String v)     { this.name = v; }
    public void setEmail(String v)    { this.email = v; }
    public void setUsername(String v) { this.username = v; }
    public void setPassword(String v) { this.password = v; }
    public void setRole(String v)     { this.role = v; }
}