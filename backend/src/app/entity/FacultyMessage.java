package app.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "faculty_messages")
public class FacultyMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "title", nullable = false, length = 150)
    private String title;

    @Column(name = "content", nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "target_category", nullable = false, length = 40)
    private String targetCategory;

    @Column(name = "target_risk_level", nullable = false, length = 20)
    private String targetRiskLevel;

    @Column(name = "target_summary", length = 200)
    private String targetSummary;

    @Column(name = "target_student_ids", columnDefinition = "TEXT")
    private String targetStudentIds;

    @Column(name = "recipient_count", nullable = false)
    private Integer recipientCount;

    @Column(name = "sender_name", length = 120)
    private String senderName;

    @Column(name = "sender_username", length = 50)
    private String senderUsername;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    public void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
        if (this.recipientCount == null) {
            this.recipientCount = 0;
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public String getTargetCategory() {
        return targetCategory;
    }

    public void setTargetCategory(String targetCategory) {
        this.targetCategory = targetCategory;
    }

    public String getTargetRiskLevel() {
        return targetRiskLevel;
    }

    public void setTargetRiskLevel(String targetRiskLevel) {
        this.targetRiskLevel = targetRiskLevel;
    }

    public String getTargetSummary() {
        return targetSummary;
    }

    public void setTargetSummary(String targetSummary) {
        this.targetSummary = targetSummary;
    }

    public String getTargetStudentIds() {
        return targetStudentIds;
    }

    public void setTargetStudentIds(String targetStudentIds) {
        this.targetStudentIds = targetStudentIds;
    }

    public Integer getRecipientCount() {
        return recipientCount;
    }

    public void setRecipientCount(Integer recipientCount) {
        this.recipientCount = recipientCount;
    }

    public String getSenderName() {
        return senderName;
    }

    public void setSenderName(String senderName) {
        this.senderName = senderName;
    }

    public String getSenderUsername() {
        return senderUsername;
    }

    public void setSenderUsername(String senderUsername) {
        this.senderUsername = senderUsername;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
