package com.example.booking.availability;

import java.util.List;

public record AvailabilityDayResponse(String date, List<SlotResponse> slots) {}
