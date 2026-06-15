// ─────────────────────────────────────────────────────────────
// FILE: src/main/java/com/supportdesk/controller/AuthController.java
// ─────────────────────────────────────────────────────────────
package com.supportdesk.controller;

import com.supportdesk.model.User;
import com.supportdesk.repository.UserRepository;
import com.supportdesk.payload.AuthRequest;
import com.supportdesk.payload.AuthResponse;
import com.supportdesk.payload.SignupRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")   // Allow React dev server
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    // ── SIGN UP ─────────────────────────────────────────────
    @PostMapping("/signup")
    public ResponseEntity<?> signup(@RequestBody SignupRequest req) {

        // Check username already taken
        if (userRepository.existsByUsername(req.getUsername())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new ErrorResponse("Username already taken. Please choose another."));
        }

        // Check email already used
        if (userRepository.existsByEmail(req.getEmail())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new ErrorResponse("Email already registered. Please log in."));
        }

        // Create and save user
        User user = new User();
        user.setName(req.getName());
        user.setEmail(req.getEmail());
        user.setUsername(req.getUsername());
        user.setPassword(passwordEncoder.encode(req.getPassword()));
        user.setRole(req.getRole());   // "admin" or "customer"

        userRepository.save(user);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new MessageResponse("Account created successfully!"));
    }

    // ── LOGIN ────────────────────────────────────────────────
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody AuthRequest req) {

        Optional<User> optUser = userRepository.findByUsername(req.getUsername());

        if (optUser.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse("Invalid username or password."));
        }

        User user = optUser.get();

        // Check password
        if (!passwordEncoder.matches(req.getPassword(), user.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse("Invalid username or password."));
        }

        // Check role matches the portal they're trying to log in to
        if (!user.getRole().equals(req.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new ErrorResponse("This account is not registered as " + req.getRole() + ". Please select the correct portal."));
        }

        // Generate a simple token (use JWT in production)
        String token = UUID.randomUUID().toString();

        AuthResponse response = new AuthResponse(
                user.getId(),
                user.getName(),
                user.getUsername(),
                user.getEmail(),
                user.getRole(),
                token
        );

        return ResponseEntity.ok(response);
    }

    // ── Inner helper classes (or put these in separate files) ─
    static class ErrorResponse {
        public String message;
        ErrorResponse(String message) { this.message = message; }
    }
    static class MessageResponse {
        public String message;
        MessageResponse(String message) { this.message = message; }
    }
}


// ─────────────────────────────────────────────────────────────
// FILE: src/main/java/com/supportdesk/model/User.java
// ─────────────────────────────────────────────────────────────
package com.supportdesk.model;

import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(unique = true, nullable = false)
    private String username;

    @Column(nullable = false)
    private String password;       // BCrypt hashed

    @Column(nullable = false)
    private String role;           // "admin" or "customer"

    // ── Getters & Setters ────────────────────────
    public Long   getId()       { return id; }
    public String getName()     { return name; }
    public String getEmail()    { return email; }
    public String getUsername() { return username; }
    public String getPassword() { return password; }
    public String getRole()     { return role; }

    public void setId(Long id)           { this.id = id; }
    public void setName(String name)     { this.name = name; }
    public void setEmail(String email)   { this.email = email; }
    public void setUsername(String u)    { this.username = u; }
    public void setPassword(String p)    { this.password = p; }
    public void setRole(String role)     { this.role = role; }
}


// ─────────────────────────────────────────────────────────────
// FILE: src/main/java/com/supportdesk/repository/UserRepository.java
// ─────────────────────────────────────────────────────────────
package com.supportdesk.repository;

import com.supportdesk.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);
}


// ─────────────────────────────────────────────────────────────
// FILE: src/main/java/com/supportdesk/payload/SignupRequest.java
// ─────────────────────────────────────────────────────────────
package com.supportdesk.payload;

public class SignupRequest {
    private String name;
    private String email;
    private String username;
    private String password;
    private String role;     // "admin" | "customer"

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


// ─────────────────────────────────────────────────────────────
// FILE: src/main/java/com/supportdesk/payload/AuthRequest.java
// ─────────────────────────────────────────────────────────────
package com.supportdesk.payload;

public class AuthRequest {
    private String username;
    private String password;
    private String role;     // "admin" | "customer"  (to verify correct portal)

    public String getUsername() { return username; }
    public String getPassword() { return password; }
    public String getRole()     { return role; }

    public void setUsername(String v) { this.username = v; }
    public void setPassword(String v) { this.password = v; }
    public void setRole(String v)     { this.role = v; }
}


// ─────────────────────────────────────────────────────────────
// FILE: src/main/java/com/supportdesk/payload/AuthResponse.java
// ─────────────────────────────────────────────────────────────
package com.supportdesk.payload;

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


// ─────────────────────────────────────────────────────────────
// FILE: src/main/java/com/supportdesk/config/SecurityConfig.java
// ─────────────────────────────────────────────────────────────
package com.supportdesk.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**").permitAll()   // public
                .anyRequest().authenticated()
            );
        return http.build();
    }
}


// ─────────────────────────────────────────────────────────────
// FILE: src/main/resources/application.properties
// ─────────────────────────────────────────────────────────────
// spring.datasource.url=jdbc:postgresql://localhost:5432/supportdesk
// spring.datasource.username=postgres
// spring.datasource.password=YOUR_PASSWORD_HERE
// spring.datasource.driver-class-name=org.postgresql.Driver
// spring.jpa.hibernate.ddl-auto=update
// spring.jpa.show-sql=true
// spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.PostgreSQLDialect
// server.port=8080


// ─────────────────────────────────────────────────────────────
// FILE: pom.xml  — add these dependencies inside <dependencies>
// ─────────────────────────────────────────────────────────────
/*
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-data-jpa</artifactId>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-security</artifactId>
</dependency>
<dependency>
    <groupId>org.postgresql</groupId>
    <artifactId>postgresql</artifactId>
    <scope>runtime</scope>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-validation</artifactId>
</dependency>
*/
