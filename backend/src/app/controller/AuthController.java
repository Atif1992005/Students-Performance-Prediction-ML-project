package app.controller;

import app.dto.LoginRequest;
import app.dto.LoginResponse;
import app.dto.ResetPasswordRequest;
import app.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        LoginResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/students/{studentId}/reset-password")
    public ResponseEntity<Map<String, String>> resetStudentPassword(
            @PathVariable Long studentId,
            @Valid @RequestBody ResetPasswordRequest request
    ) {
        authService.resetStudentPassword(studentId, request.newPassword());
        return ResponseEntity.ok(Map.of(
                "message", "Password updated successfully for Roll No. " + studentId + "."
        ));
    }
}
