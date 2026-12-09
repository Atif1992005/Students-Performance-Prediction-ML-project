package app.dto;

import app.entity.FacultyMessage;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;

public record FacultyMessageResponse(
        Long id,
        String title,
        String content,
        String targetCategory,
        String targetRiskLevel,
        String targetSummary,
        List<Long> targetStudentIds,
        Integer recipientCount,
        String senderName,
        String senderUsername,
        Instant createdAt
) {
    public static FacultyMessageResponse from(FacultyMessage entity) {
        List<Long> ids = List.of();
        if (entity.getTargetStudentIds() != null && !entity.getTargetStudentIds().isBlank()) {
            ids = Arrays.stream(entity.getTargetStudentIds().split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .map(Long::valueOf)
                    .toList();
        }
        return new FacultyMessageResponse(
                entity.getId(),
                entity.getTitle(),
                entity.getContent(),
                entity.getTargetCategory(),
                entity.getTargetRiskLevel(),
                entity.getTargetSummary(),
                ids,
                entity.getRecipientCount(),
                entity.getSenderName(),
                entity.getSenderUsername(),
                entity.getCreatedAt()
        );
    }
}
