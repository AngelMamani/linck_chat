import "../../domain/entities/voice.dart";
import "../../domain/errors/app_exception.dart";
import "../../domain/repositories/voice_repository.dart";
import "../http/api_client.dart";

class ChimeMeetingApiRepository implements VoiceMeetingRepository {
  ChimeMeetingApiRepository(this._api);
  final ApiClient _api;

  @override
  Future<ChimeSessionCredentials> joinMeeting({
    required String externalMeetingId,
    required String attendeeName,
    required String attendeeExternalId,
  }) async {
    final data = await _api.request(
      "/api/voice/chime/join",
      method: "POST",
      body: {
        "externalMeetingId": externalMeetingId,
        "title": externalMeetingId,
        "meetingId": externalMeetingId,
        "channelId": externalMeetingId,
        "name": attendeeName,
        "attendeeName": attendeeName,
        "attendeeExternalId": attendeeExternalId,
        "userName": attendeeName,
        "region": "us-east-1",
      },
    );

    final meeting = data["Meeting"] ?? data["meeting"];
    final attendee = data["Attendee"] ?? data["attendee"];

    if (meeting is! Map || attendee is! Map) {
      throw AppException("El backend no devolvió Meeting/Attendee válidos.");
    }

    return ChimeSessionCredentials(
      meeting: Map<String, dynamic>.from(meeting),
      attendee: Map<String, dynamic>.from(attendee),
    );
  }
}
