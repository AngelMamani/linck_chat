class User {
  const User({
    required this.id,
    required this.email,
    required this.name,
    required this.username,
    this.avatarUrl,
    this.status = "offline",
    this.emailVerified = false,
  });

  final String id;
  final String email;
  final String name;
  final String username;
  final String? avatarUrl;
  final String status;
  final bool emailVerified;

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: (json["id"] ?? json["_id"] ?? "").toString(),
      email: (json["email"] ?? "").toString(),
      name: (json["name"] ?? "").toString(),
      username: (json["username"] ?? "").toString(),
      avatarUrl: json["avatarUrl"]?.toString(),
      status: (json["status"] ?? "offline").toString(),
      emailVerified: json["emailVerified"] == true,
    );
  }

  Map<String, dynamic> toJson() => {
        "id": id,
        "email": email,
        "name": name,
        "username": username,
        "avatarUrl": avatarUrl,
        "status": status,
        "emailVerified": emailVerified,
      };

  User copyWith({
    String? name,
    String? username,
    String? email,
    String? avatarUrl,
    String? status,
    bool? emailVerified,
  }) {
    return User(
      id: id,
      email: email ?? this.email,
      name: name ?? this.name,
      username: username ?? this.username,
      avatarUrl: avatarUrl ?? this.avatarUrl,
      status: status ?? this.status,
      emailVerified: emailVerified ?? this.emailVerified,
    );
  }
}
