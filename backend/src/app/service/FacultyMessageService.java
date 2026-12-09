package app.service;

import app.dto.FacultyMessageRequest;
import app.dto.FacultyMessageResponse;
import app.entity.FacultyMessage;
import app.entity.Student;
import app.exception.ResourceNotFoundException;
import app.repository.FacultyMessageRepository;
import app.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class FacultyMessageService {

    private static final Set<String> VALID_CATEGORIES = Set.of(
            "ALL", "OVERALL_RISK", "ATTENDANCE", "CGPA", "BACKLOGS", "TEST_SCORE", "ASSIGNMENTS"
    );
    private static final Set<String> VALID_RISK_LEVELS = Set.of("ALL", "HIGH", "MEDIUM", "LOW");

    private final FacultyMessageRepository messageRepository;
    private final StudentRepository studentRepository;

    public FacultyMessageService(
            FacultyMessageRepository messageRepository,
            StudentRepository studentRepository
    ) {
        this.messageRepository = messageRepository;
        this.studentRepository = studentRepository;
    }

    @Transactional
    public FacultyMessageResponse createMessage(FacultyMessageRequest request) {
        String category = normalizeCategory(request.targetCategory());
        String riskLevel = "ALL".equals(category) ? "ALL" : normalizeRiskLevel(request.targetRiskLevel());

        FacultyMessage message = new FacultyMessage();
        message.setTitle(request.title().trim());
        message.setContent(request.content().trim());
        message.setTargetCategory(category);
        message.setTargetRiskLevel(riskLevel);
        message.setTargetSummary(
                request.targetSummary() != null && !request.targetSummary().isBlank()
                        ? request.targetSummary().trim()
                        : buildDefaultSummary(category, riskLevel)
        );
        message.setSenderName(
                request.senderName() != null && !request.senderName().isBlank()
                        ? request.senderName().trim()
                        : "Faculty Advisor"
        );
        message.setSenderUsername(
                request.senderUsername() != null && !request.senderUsername().isBlank()
                        ? request.senderUsername().trim()
                        : "FACULTY"
        );

        if ("ALL".equals(category)) {
            int total = (int) studentRepository.count();
            message.setTargetStudentIds(null);
            message.setRecipientCount(total);
        } else if (request.targetStudentIds() != null) {
            List<Long> uniqueIds = request.targetStudentIds().stream().distinct().toList();
            String joined = uniqueIds.stream().map(String::valueOf).collect(Collectors.joining(","));
            message.setTargetStudentIds(joined);
            message.setRecipientCount(uniqueIds.size());
        } else {
            List<Student> allStudents = studentRepository.findAll();
            int matched = (int) allStudents.stream()
                    .filter(s -> matchesCriteria(s, category, riskLevel))
                    .count();
            message.setTargetStudentIds(null);
            message.setRecipientCount(matched);
        }

        FacultyMessage saved = messageRepository.save(message);
        return FacultyMessageResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<FacultyMessageResponse> getAllMessages() {
        return messageRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(FacultyMessageResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<FacultyMessageResponse> getMessagesForStudent(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found: " + studentId));

        return messageRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .filter(msg -> isTargetedToStudent(msg, student))
                .map(FacultyMessageResponse::from)
                .toList();
    }

    @Transactional
    public void deleteMessage(Long id) {
        if (!messageRepository.existsById(id)) {
            throw new ResourceNotFoundException("Message not found: " + id);
        }
        messageRepository.deleteById(id);
    }

    private boolean isTargetedToStudent(FacultyMessage msg, Student student) {
        String category = normalizeCategory(msg.getTargetCategory());
        if ("ALL".equals(category)) {
            return true;
        }
        String idsRaw = msg.getTargetStudentIds();
        if (idsRaw != null) {
            if (idsRaw.isBlank()) {
                return false;
            }
            String studentIdStr = String.valueOf(student.getId());
            return Arrays.stream(idsRaw.split(","))
                    .map(String::trim)
                    .anyMatch(studentIdStr::equals);
        }
        return matchesCriteria(student, category, normalizeRiskLevel(msg.getTargetRiskLevel()));
    }

    public static boolean matchesCriteria(Student student, String category, String riskLevel) {
        if ("ALL".equals(category)) {
            return true;
        }
        if ("ALL".equals(riskLevel)) {
            return true;
        }
        String tier = switch (category) {
            case "ATTENDANCE" -> categorizeAttendance(student.getCurrentSemesterAttendance());
            case "CGPA" -> categorizeCgpa(student.getCgpa(), student.getBacklogs());
            case "BACKLOGS" -> categorizeBacklogs(student.getBacklogs());
            case "TEST_SCORE" -> categorizeTestScore(student.getCurrentSemesterTestScore());
            case "ASSIGNMENTS" -> categorizeAssignments(student.getAssignmentCompletionPercent());
            case "OVERALL_RISK" -> resolveOverallRisk(student);
            default -> "MEDIUM";
        };
        return tier.equals(riskLevel);
    }

    private static String categorizeAttendance(Double att) {
        if (att == null) return "MEDIUM";
        if (att >= 75.0) return "LOW";
        if (att >= 60.0) return "MEDIUM";
        return "HIGH";
    }

    private static String categorizeCgpa(Double cgpa, Integer backlogs) {
        if (backlogs != null && backlogs > 0) return "MEDIUM";
        if (cgpa == null) return "MEDIUM";
        if (cgpa >= 7.5) return "LOW";
        if (cgpa >= 6.0) return "MEDIUM";
        return "HIGH";
    }

    private static String categorizeBacklogs(Integer backlogs) {
        if (backlogs == null || backlogs <= 0) return "LOW";
        if (backlogs <= 2) return "MEDIUM";
        return "HIGH";
    }

    private static String categorizeTestScore(Double score) {
        if (score == null) return "MEDIUM";
        if (score >= 60.0) return "LOW";
        if (score >= 40.0) return "MEDIUM";
        return "HIGH";
    }

    private static String categorizeAssignments(Double assign) {
        if (assign == null) return "HIGH";
        if (assign >= 60.0) return "LOW";
        if (assign >= 30.0) return "MEDIUM";
        return "HIGH";
    }

    private static String resolveOverallRisk(Student s) {
        List<String> tiers = List.of(
                categorizeAttendance(s.getCurrentSemesterAttendance()),
                categorizeCgpa(s.getCgpa(), s.getBacklogs()),
                categorizeBacklogs(s.getBacklogs()),
                categorizeTestScore(s.getCurrentSemesterTestScore()),
                categorizeAssignments(s.getAssignmentCompletionPercent())
        );
        if (tiers.contains("HIGH")) return "HIGH";
        if (tiers.stream().allMatch("LOW"::equals)) return "LOW";
        return "MEDIUM";
    }

    private static String normalizeCategory(String category) {
        if (category == null) {
            throw new IllegalArgumentException("Target category is required.");
        }
        String norm = category.trim().toUpperCase(Locale.ROOT);
        if (!VALID_CATEGORIES.contains(norm)) {
            throw new IllegalArgumentException("Unsupported target category: " + category);
        }
        return norm;
    }

    private static String normalizeRiskLevel(String riskLevel) {
        if (riskLevel == null) {
            throw new IllegalArgumentException("Target risk level is required.");
        }
        String norm = riskLevel.trim().toUpperCase(Locale.ROOT);
        if ("MID".equals(norm)) {
            norm = "MEDIUM";
        }
        if (!VALID_RISK_LEVELS.contains(norm)) {
            throw new IllegalArgumentException("Unsupported target risk level: " + riskLevel);
        }
        return norm;
    }

    private static String buildDefaultSummary(String category, String riskLevel) {
        if ("ALL".equals(category)) {
            return "All Enrolled Students";
        }
        String catLabel = switch (category) {
            case "OVERALL_RISK" -> "Overall Academic Risk";
            case "ATTENDANCE" -> "Attendance";
            case "CGPA" -> "Cumulative CGPA";
            case "BACKLOGS" -> "Active Backlogs";
            case "TEST_SCORE" -> "Average Test Score";
            case "ASSIGNMENTS" -> "Assignment Completion";
            default -> category;
        };
        String riskLabel = switch (riskLevel) {
            case "HIGH" -> "High Risk";
            case "MEDIUM" -> "Medium Risk";
            case "LOW" -> "Low Risk";
            default -> "All Tiers";
        };
        return catLabel + " â€” " + riskLabel;
    }
}
