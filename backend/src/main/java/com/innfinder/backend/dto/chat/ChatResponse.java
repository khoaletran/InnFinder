package com.innfinder.backend.dto.chat;

import com.innfinder.backend.dto.room.RoomSummaryResponse;
import com.innfinder.backend.dto.roommate.RoommateDtos;
import java.util.List;

public record ChatResponse(
        String message,
        List<RoomSummaryResponse> rooms,
        Action action,
        SearchCriteria criteria,
        List<String> suggestions,
        String searchMode,
        List<RoommateDtos.Post> roommatePosts) {
    public ChatResponse(
            String message,
            List<RoomSummaryResponse> rooms,
            Action action,
            SearchCriteria criteria,
            List<String> suggestions,
            String searchMode) {
        this(message, rooms, action, criteria, suggestions, searchMode, List.of());
    }

    public record Action(String type, String roomId) {}
}
