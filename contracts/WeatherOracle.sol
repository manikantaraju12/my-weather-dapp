// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@chainlink/contracts/src/v0.8/ChainlinkClient.sol";
import "@chainlink/contracts/src/v0.8/interfaces/LinkTokenInterface.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract WeatherOracle is ChainlinkClient, Ownable {
    using Chainlink for Chainlink.Request;

    event WeatherRequested(bytes32 indexed requestId, string city, address indexed requester);
    event WeatherReported(
        bytes32 indexed requestId,
        string city,
        int256 temperature,
        string description,
        uint256 timestamp
    );

    struct WeatherReport {
        string city;
        int256 temperature;
        string description;
        uint256 timestamp;
        address requester;
    }

    mapping(bytes32 => WeatherReport) public weatherReports;
    mapping(bytes32 => string) private requestCities;
    mapping(bytes32 => address) public requesters;

    address public oracle;
    bytes32 public jobId;
    uint256 public fee;

    constructor(address _link, address _oracle, bytes32 _jobId, uint256 _fee) Ownable() {
        require(_link != address(0), "Invalid LINK token");
        require(_oracle != address(0), "Invalid oracle");
        require(_jobId != bytes32(0), "Invalid jobId");
        require(_fee > 0, "Invalid fee");

        setChainlinkToken(_link);
        setChainlinkOracle(_oracle);

        oracle = _oracle;
        jobId = _jobId;
        fee = _fee;
    }

    function requestWeather(string calldata _city) external payable returns (bytes32 requestId) {
        require(bytes(_city).length > 0, "City required");
        require(oracle != address(0), "Oracle not configured");
        require(jobId != bytes32(0), "JobId not configured");
        require(fee > 0, "Fee not configured");

        uint256 linkBalance = LinkTokenInterface(chainlinkTokenAddress()).balanceOf(address(this));
        require(linkBalance >= fee, "Insufficient LINK balance");

        Chainlink.Request memory request = buildChainlinkRequest(jobId, address(this), this.fulfill.selector);
        request.add("city", _city);

        requestId = sendChainlinkRequestTo(oracle, request, fee);
        requestCities[requestId] = _city;
        requesters[requestId] = msg.sender;

        emit WeatherRequested(requestId, _city, msg.sender);
    }

    function fulfill(bytes32 _requestId, string memory _weatherData) public recordChainlinkFulfillment(_requestId) {
        string memory city = requestCities[_requestId];
        require(bytes(city).length > 0, "Unknown request");

        (int256 temperature, string memory description) = _parseWeatherData(_weatherData);
        address requester = requesters[_requestId];

        weatherReports[_requestId] = WeatherReport({
            city: city,
            temperature: temperature,
            description: description,
            timestamp: block.timestamp,
            requester: requester
        });

        emit WeatherReported(_requestId, city, temperature, description, block.timestamp);

        delete requestCities[_requestId];
        delete requesters[_requestId];
    }

    function updateOracle(address _oracle) external onlyOwner {
        require(_oracle != address(0), "Invalid oracle");
        oracle = _oracle;
        setChainlinkOracle(_oracle);
    }

    function updateJobId(bytes32 _jobId) external onlyOwner {
        require(_jobId != bytes32(0), "Invalid jobId");
        jobId = _jobId;
    }

    function updateFee(uint256 _fee) external onlyOwner {
        require(_fee > 0, "Invalid fee");
        fee = _fee;
    }

    function withdrawLink(address _to, uint256 _amount) external onlyOwner {
        require(_to != address(0), "Invalid recipient");
        bool success = LinkTokenInterface(chainlinkTokenAddress()).transfer(_to, _amount);
        require(success, "LINK transfer failed");
    }

    function pendingCity(bytes32 _requestId) external view returns (string memory) {
        return requestCities[_requestId];
    }

    function _parseWeatherData(string memory weatherData)
        internal
        pure
        returns (int256 temperature, string memory description)
    {
        bytes memory raw = bytes(weatherData);
        require(raw.length > 0, "Weather payload empty");

        temperature = _extractTemperature(raw);
        description = _extractDescription(raw);
        require(bytes(description).length > 0, "Description missing");
    }

    function _extractTemperature(bytes memory raw) internal pure returns (int256) {
        (uint256 idx, bool found) = _findJsonKey(raw, bytes('"temperature"'));
        if (!found) {
            (idx, found) = _findJsonKey(raw, bytes('"temp"'));
        }
        require(found, "Temperature missing");

        uint256 i = idx;
        while (i < raw.length && raw[i] == bytes1(" ")) {
            i++;
        }

        bool negative = false;
        if (i < raw.length && raw[i] == bytes1("-")) {
            negative = true;
            i++;
        }

        uint256 value = 0;
        bool hasDigits = false;
        while (i < raw.length && raw[i] >= bytes1("0") && raw[i] <= bytes1("9")) {
            hasDigits = true;
            value = value * 10 + (uint8(raw[i]) - uint8(bytes1("0")));
            i++;
        }

        require(hasDigits, "Invalid temperature");
        return negative ? -int256(value) : int256(value);
    }

    function _extractDescription(bytes memory raw) internal pure returns (string memory) {
        (uint256 idx, bool found) = _findJsonKey(raw, bytes('"description"'));
        require(found, "Description key missing");

        uint256 i = idx;
        while (i < raw.length && raw[i] == bytes1(" ")) {
            i++;
        }
        require(i < raw.length && raw[i] == bytes1('"'), "Invalid description");
        uint256 start = i + 1;
        uint256 end = start;
        while (end < raw.length && raw[end] != bytes1('"')) {
            end++;
        }

        require(end > start, "Invalid description");
        return _sliceToString(raw, start, end);
    }

    function _findJsonKey(bytes memory raw, bytes memory key) internal pure returns (uint256, bool) {
        (uint256 idx, bool found) = _indexOf(raw, key);
        if (!found) {
            return (0, false);
        }

        uint256 i = idx + key.length;
        while (i < raw.length && raw[i] == bytes1(" ")) {
            i++;
        }
        require(i < raw.length && raw[i] == bytes1(":"), "Malformed JSON key");
        i++;

        return (i, true);
    }

    function _indexOf(bytes memory haystack, bytes memory needle) internal pure returns (uint256, bool) {
        if (needle.length == 0 || haystack.length < needle.length) {
            return (0, false);
        }

        for (uint256 i = 0; i <= haystack.length - needle.length; i++) {
            bool matchFound = true;
            for (uint256 j = 0; j < needle.length; j++) {
                if (haystack[i + j] != needle[j]) {
                    matchFound = false;
                    break;
                }
            }
            if (matchFound) {
                return (i, true);
            }
        }
        return (0, false);
    }

    function _sliceToString(bytes memory source, uint256 start, uint256 end) internal pure returns (string memory) {
        bytes memory output = new bytes(end - start);
        for (uint256 i = start; i < end; i++) {
            output[i - start] = source[i];
        }
        return string(output);
    }
}
