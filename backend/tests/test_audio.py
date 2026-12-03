from backend.app.cv.audio_detector import AudioImpactDetector

def test_audio_detector_initialization():
    detector = AudioImpactDetector(sample_rate=16000)
    assert detector.sample_rate == 16000
    # Missing file returns None safely
    res = detector.detect_impact_spike("non_existent_file.mp4")
    assert res is None
