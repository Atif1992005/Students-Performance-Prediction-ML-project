package app.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record FacultyMessageRequest(
        @NotBlank(message = "Message title is required.")
        @Size(max = 150, message = "Title must be at most 150 characters.")
        String title,

        @NotBlank(message = "Message content is required.")
        @Size(max = 4000, message = "Message content must be at most 4000 characters.")
        String content,

        @NotBlank(message = "Target category is required.")
        String targetCategory,

        @NotBlank(message = "Target risk level is required.")
        String targetRiskLevel,

        String targetSummary,

        List<Long> targetStudentIds,

        String senderName,

        String senderUsername
) {
}
