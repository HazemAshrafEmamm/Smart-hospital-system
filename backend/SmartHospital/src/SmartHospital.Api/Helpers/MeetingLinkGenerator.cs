namespace SmartHospital.Api.Helpers;

public static class MeetingLinkGenerator
{
    public static string Generate()
    {
        // Generate a pseudo-Google Meet style link
        var segment1 = GenerateSegment(3);
        var segment2 = GenerateSegment(4);
        var segment3 = GenerateSegment(3);
        return $"https://meet.google.com/{segment1}-{segment2}-{segment3}";
    }

    private static string GenerateSegment(int length)
    {
        const string chars = "abcdefghijklmnopqrstuvwxyz";
        var random = new Random();
        return new string(Enumerable.Range(0, length).Select(_ => chars[random.Next(chars.Length)]).ToArray());
    }
}
