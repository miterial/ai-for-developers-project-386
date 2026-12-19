package com.example.booking.booking;

import java.net.URI;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

  private final BookingService service;

  public BookingController(BookingService service) {
    this.service = service;
  }

  @PostMapping
  public ResponseEntity<BookingResponse> create(@RequestBody JsonNode body) {
    Booking created = service.create(BookingRequestParser.parse(body));
    return ResponseEntity.created(URI.create("/api/bookings/" + created.id()))
        .body(BookingResponse.from(created));
  }
}
