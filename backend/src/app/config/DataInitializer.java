package app.config;

import app.dto.BatchImportResponse;
import app.entity.Student;
import app.entity.User;
import app.repository.StudentRepository;
import app.repository.UserRepository;
import app.service.StudentService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.util.List;
import java.util.Optional;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final StudentService studentService;

    public DataInitializer(
            UserRepository userRepository,
            StudentRepository studentRepository,
            StudentService studentService
    ) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.studentService = studentService;
    }

    @Override
    public void run(String... args) {
        // 1. Initialize Faculty Account F0001 if missing
        if (!userRepository.existsByUsernameIgnoreCase("F0001")) {
            User faculty = new User(
                    "F0001",
                    "password123",
                    "FACULTY",
                    "Dr. Ramesh Sharma (Faculty Advisor)",
                    null
            );
            userRepository.save(faculty);
            log.info("[Auth] Created default faculty account: F0001");
        }

        // 2. Auto-seed 66 sample students if database is empty (for fresh cloud DBs)
        if (studentRepository.count() == 0) {
            ClassPathResource seedCsv = new ClassPathResource("seed/students_66.csv");
            if (seedCsv.exists()) {
                try (InputStream is = seedCsv.getInputStream()) {
                    BatchImportResponse result = studentService.importCsvStream(is);
                    log.info("[Seed] {}", result.message());
                } catch (Exception ex) {
                    log.warn("[Seed] Could not auto-seed students_66.csv: {}", ex.getMessage());
                }
            }
        }

        // 3. Synchronize Student Accounts using Roll Numbers (101, 102, ...)
        List<Student> students = studentRepository.findAll();
        for (Student student : students) {
            String rollNo = String.valueOf(student.getId());
            Optional<User> existingUser = userRepository.findByStudentId(student.getId());
            if (existingUser.isPresent()) {
                User user = existingUser.get();
                if (!rollNo.equals(user.getUsername())) {
                    user.setUsername(rollNo);
                    user.setFullName(
                            student.getName() != null && !student.getName().isBlank()
                                    ? student.getName()
                                    : "Student (Roll No. " + rollNo + ")"
                    );
                    userRepository.save(user);
                }
            } else if (!userRepository.existsByUsernameIgnoreCase(rollNo)) {
                User studentUser = new User(
                        rollNo,
                        "password123",
                        "STUDENT",
                        student.getName() != null && !student.getName().isBlank()
                                ? student.getName()
                                : "Student (Roll No. " + rollNo + ")",
                        student.getId()
                );
                userRepository.save(studentUser);
            }
        }
        log.info("[Auth] Synchronized roll number accounts for {} students.", students.size());
    }
}
