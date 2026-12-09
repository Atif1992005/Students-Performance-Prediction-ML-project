package app.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import app.dto.FacultyMessageRequest;
import app.dto.FacultyMessageResponse;
import app.exception.ResourceNotFoundException;
import app.service.FacultyMessageService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(FacultyMessageController.class)
class FacultyMessageControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private FacultyMessageService messageService;

    private FacultyMessageResponse sampleResponse() {
        return new FacultyMessageResponse(
                1L,
                "Attendance Warning",
                "Please attend extra practical sessions this week.",
                "ATTENDANCE",
                "HIGH",
                "Attendance â€” High Risk (< 60%)",
                List.of(107L, 126L),
                2,
                "Dr. Ramesh Sharma",
                "F0001",
                Instant.now()
        );
    }

    @Test
    void listAll_ReturnsMessages() throws Exception {
        when(messageService.getAllMessages()).thenReturn(List.of(sampleResponse()));

        mockMvc.perform(get("/api/messages"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].targetCategory").value("ATTENDANCE"))
                .andExpect(jsonPath("$[0].targetRiskLevel").value("HIGH"));
    }

    @Test
    void create_ValidPayload_Returns201() throws Exception {
        FacultyMessageRequest req = new FacultyMessageRequest(
                "Attendance Warning",
                "Please attend extra practical sessions this week.",
                "ATTENDANCE",
                "HIGH",
                "Attendance â€” High Risk (< 60%)",
                List.of(107L, 126L),
                "Dr. Ramesh Sharma",
                "F0001"
        );
        when(messageService.createMessage(any(FacultyMessageRequest.class))).thenReturn(sampleResponse());

        mockMvc.perform(post("/api/messages")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.recipientCount").value(2));
    }

    @Test
    void create_BlankTitle_Returns400() throws Exception {
        FacultyMessageRequest req = new FacultyMessageRequest(
                "",
                "Message body",
                "ATTENDANCE",
                "HIGH",
                null,
                null,
                "Dr. Ramesh Sharma",
                "F0001"
        );

        mockMvc.perform(post("/api/messages")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("validation_failed"));
    }

    @Test
    void listForStudent_ReturnsTargetedMessages() throws Exception {
        when(messageService.getMessagesForStudent(107L)).thenReturn(List.of(sampleResponse()));

        mockMvc.perform(get("/api/messages/student/107"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Attendance Warning"));
    }

    @Test
    void listForStudent_UnknownStudent_Returns404() throws Exception {
        when(messageService.getMessagesForStudent(999L))
                .thenThrow(new ResourceNotFoundException("Student not found: 999"));

        mockMvc.perform(get("/api/messages/student/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("not_found"));
    }

    @Test
    void delete_Existing_Returns204() throws Exception {
        doNothing().when(messageService).deleteMessage(1L);

        mockMvc.perform(delete("/api/messages/1"))
                .andExpect(status().isNoContent());
    }

    @Test
    void delete_Missing_Returns404() throws Exception {
        doThrow(new ResourceNotFoundException("Message not found: 99")).when(messageService).deleteMessage(99L);

        mockMvc.perform(delete("/api/messages/99"))
                .andExpect(status().isNotFound());
    }
}
