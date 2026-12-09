package app.controller;

import app.dto.FacultyMessageRequest;
import app.dto.FacultyMessageResponse;
import app.service.FacultyMessageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/messages")
public class FacultyMessageController {

    private final FacultyMessageService messageService;

    public FacultyMessageController(FacultyMessageService messageService) {
        this.messageService = messageService;
    }

    @GetMapping
    public List<FacultyMessageResponse> listAll() {
        return messageService.getAllMessages();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FacultyMessageResponse create(@Valid @RequestBody FacultyMessageRequest request) {
        return messageService.createMessage(request);
    }

    @GetMapping("/student/{studentId}")
    public List<FacultyMessageResponse> listForStudent(@PathVariable Long studentId) {
        return messageService.getMessagesForStudent(studentId);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        messageService.deleteMessage(id);
    }
}
